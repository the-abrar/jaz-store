import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CodPaymentProvider, DemoCardPaymentProvider, PayHerePaymentProvider } from '../payment/providers';
import { calculateShipping } from '../shipping/shipping';
import { CheckoutDto, CouponValidateDto, PaymentMethod } from './dto/checkout.dto';
import { MailService } from '../mail/mail.service';
import { orderConfirmationEmail } from '../mail/templates';
import { config } from '../config/env';

const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000; // 5 minutes

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    private prisma: PrismaService,
    private codProvider: CodPaymentProvider,
    private demoCardProvider: DemoCardPaymentProvider,
    private payhereProvider: PayHerePaymentProvider,
    private notifications: NotificationsService,
    private mail: MailService,
  ) {}

  private getProvider(paymentMethod: PaymentMethod) {
    if (paymentMethod === PaymentMethod.COD) return this.codProvider;
    if (paymentMethod === PaymentMethod.DEMO_CARD) return this.demoCardProvider;
    if (paymentMethod === PaymentMethod.PAYHERE) return this.payhereProvider;
    throw new BadRequestException('Unsupported payment method');
  }

  async validateCoupon(code: string, userId: string) {
    const now = new Date();
    const coupon = await this.prisma.coupon.findUnique({ where: { code } });
    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }
    if (!coupon.isActive) {
      throw new BadRequestException('Coupon is not active');
    }
    if (coupon.startsAt > now || coupon.expiresAt < now) {
      throw new BadRequestException('Coupon is not active');
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('Coupon usage limit reached');
    }
    return coupon;
  }

  async checkout(userId: string, dto: CheckoutDto, cardNumber?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { addresses: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const address = user.addresses.find((a) => a.id === dto.addressId);
    if (!address) {
      throw new NotFoundException('Address not found');
    }

    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { orderBy: { sortOrder: 'asc' } },
                seller: {
                  include: { sellerProfile: true },
                },
              },
            },
          },
        },
      },
    });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    let subtotal = 0;
    const orderItems: Array<{
      productId: string;
      name: string;
      sku: string;
      variantName: string | null;
      variantValue: string | null;
      quantity: number;
      price: number;
      image: string | null;
    }> = [];

    for (const item of cart.items) {
      const product = item.product;
      if (!product.isActive) {
        throw new BadRequestException(`${product.name} is no longer available`);
      }
      if (!product.seller?.sellerProfile || product.seller.sellerProfile.status !== 'APPROVED') {
        throw new BadRequestException(`${product.name} is not available for purchase`);
      }

      const qty = item.quantity;
      if (qty > product.stock) {
        throw new BadRequestException(
          `Not enough stock for ${product.name}. Available: ${product.stock}`,
        );
      }

      const lineTotal = Number(product.price) * qty;
      subtotal += lineTotal;

      orderItems.push({
        productId: product.id,
        name: product.name,
        sku: product.sku,
        variantName: item.variantName ?? null,
        variantValue: item.variantValue ?? null,
        quantity: qty,
        price: Number(product.price),
        image: product.images?.[0]?.url ?? null,
      });
    }

    const shipping = calculateShipping(subtotal);
    let discount = 0;
    let couponCode: string | null = null;

    // Apply WELCOME10 if applicable (no coupon code provided in checkout, but we can check)
    // For now, coupon is applied via separate endpoint and stored in cart context
    // Simplified: no coupon auto-application

    const total = subtotal + shipping - discount;

    // Process payment
    const provider = this.getProvider(dto.paymentMethod);
    const paymentResult =
      dto.paymentMethod === PaymentMethod.PAYHERE
        ? { success: true, provider: 'payhere', transactionId: undefined as string | undefined }
        : await provider.createPayment(total, 'LKR', {
            orderId: `pending`,
            customerEmail: user.email,
            cardNumber,
          });

    if (!paymentResult.success) {
      throw new BadRequestException(paymentResult.error || 'Payment failed');
    }

    // Check idempotency - check if there's a recent pending order for this user
    const recentOrder = await this.prisma.order.findFirst({
      where: {
        userId,
        status: 'PENDING',
        paymentMethod: dto.paymentMethod,
        createdAt: {
          gte: new Date(Date.now() - IDEMPOTENCY_TTL_MS),
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentOrder) {
      return recentOrder;
    }

    // Create order in transaction
    const orderNumber = `JZ-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    const order = await this.prisma.$transaction(async (tx) => {
      // Decrement stock
      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      const initialStatus =
        dto.paymentMethod === PaymentMethod.PAYHERE
          ? 'PENDING'
          : dto.paymentMethod === PaymentMethod.COD
            ? 'PENDING'
            : 'PROCESSING';
      const initialPaymentStatus =
        dto.paymentMethod === PaymentMethod.PAYHERE
          ? 'UNPAID'
          : dto.paymentMethod === PaymentMethod.COD
            ? 'UNPAID'
            : 'PAID';

      // Create order
      const created = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: initialStatus,
          paymentStatus: initialPaymentStatus,
          paymentMethod: dto.paymentMethod,
          paymentId: paymentResult.transactionId,
          subtotal,
          tax: 0,
          shipping,
          discount,
          total,
          currency: 'LKR',
          couponCode,
          items: {
            create: orderItems,
          },
          statusHistory: {
            create: {
              status: initialStatus,
              note:
                dto.paymentMethod === PaymentMethod.PAYHERE
                  ? 'Order created, awaiting PayHere payment'
                  : 'Order created',
            },
          },
        },
        include: {
          items: true,
          statusHistory: true,
        },
      });

      return created;
    });

    if (dto.paymentMethod === PaymentMethod.PAYHERE) {
      const provider = this.getProvider(dto.paymentMethod);
      const payhere = await provider.createPayment(total, 'LKR', {
        orderId: order.id,
        itemsDescription: orderItems.map((i) => i.name).slice(0, 3).join(', ') || 'JAz Store order',
        buyer: {
          firstName: address.firstName,
          lastName: address.lastName,
          email: user.email,
          phone: address.phone ?? '',
          address: [address.address1, address.address2].filter(Boolean).join(', '),
          city: address.city,
          country: address.country || 'Sri Lanka',
        },
      });

      if (!payhere.success || !payhere.redirect) {
        await this.prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'CANCELLED',
            paymentStatus: 'FAILED',
            statusHistory: {
              create: { status: 'CANCELLED', note: 'PayHere initialization failed' },
            },
          },
        });
        throw new BadRequestException(payhere.error || 'Failed to initialize PayHere payment');
      }

      await this.prisma.order.update({
        where: { id: order.id },
        data: { paymentId: payhere.transactionId ?? order.paymentId },
      });

      return { ...order, payment: { provider: 'payhere', redirect: payhere.redirect } };
    }

    return order;
  }

  async handlePayHereNotify(payload: Record<string, string>) {
    const required = [
      'merchant_id',
      'order_id',
      'payhere_amount',
      'payhere_currency',
      'status_code',
      'md5sig',
    ];
    for (const key of required) {
      if (!payload[key]) {
        this.logger.warn(`PayHere notify missing field: ${key}`);
        return { received: true, ignored: true };
      }
    }

    const valid = this.payhereProvider.verifyNotifySignature({
      merchant_id: payload.merchant_id,
      order_id: payload.order_id,
      payhere_amount: payload.payhere_amount,
      payhere_currency: payload.payhere_currency,
      status_code: payload.status_code,
      md5sig: payload.md5sig,
    });
    if (!valid) {
      this.logger.warn(`PayHere notify signature mismatch for order ${payload.order_id}`);
      return { received: true, ignored: true };
    }

    const order = await this.prisma.order.findUnique({
      where: { id: payload.order_id },
      include: { items: true },
    });
    if (!order) {
      this.logger.warn(`PayHere notify for unknown order ${payload.order_id}`);
      return { received: true, ignored: true };
    }

    const statusCode = String(payload.status_code);
    const paymentId = payload.payment_id ? String(payload.payment_id) : order.paymentId;

    if (statusCode === '2') {
      if (order.paymentStatus === 'PAID') {
        return { received: true, alreadyProcessed: true };
      }
      await this.prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PROCESSING',
          paymentStatus: 'PAID',
          paymentId,
          statusHistory: { create: { status: 'PROCESSING', note: 'PayHere payment confirmed' } },
        },
      });
      await this.notifyOrderPlaced(order.id, order.userId);
      return { received: true, status: 'PAID' };
    }

    if (statusCode === '0') {
      if (order.paymentStatus !== 'PAID') {
        await this.prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: 'UNPAID',
            paymentId,
            statusHistory: { create: { status: order.status, note: 'PayHere payment pending' } },
          },
        });
      }
      return { received: true, status: 'PENDING' };
    }

    // -1 canceled, -2 failed, -3 chargedback
    if (order.paymentStatus !== 'PAID') {
      await this.prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'CANCELLED',
          paymentStatus: 'FAILED',
          paymentId,
          statusHistory: {
            create: { status: 'CANCELLED', note: `PayHere payment failed/cancelled (${statusCode})` },
          },
        },
      });
      this.logger.warn(`PayHere payment not completed for order ${order.id} (status_code=${statusCode})`);
    }

    return { received: true, status: 'FAILED' };
  }

  // Helper is called after transaction commits
  async notifyOrderPlaced(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { email: true, name: true } },
        items: { select: { name: true, quantity: true, price: true } },
      },
    });
    if (!order) return;
    await this.notifications.create({
      userId,
      type: 'order_placed',
      title: 'Order placed',
      body: `Your order ${order.orderNumber} has been placed.`,
      link: `/orders/${orderId}`,
    });

    if (order.user?.email) {
      const { subject, html, text } = orderConfirmationEmail({
        customerName: order.user.name,
        orderNumber: order.orderNumber,
        items: order.items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          price: Number(i.price),
        })),
        total: Number(order.total),
        orderUrl: `${config.webUrl.replace(/\/$/, '')}/orders/${order.id}`,
      });
      void this.mail.sendMail({ to: order.user.email, subject, html, text }).catch(() => undefined);
    }
    // Notify seller(s) about new order
    const items = await this.prisma.orderItem.findMany({
      where: { orderId },
      include: { product: { select: { sellerId: true, name: true } } },
    });
    const sellerIds = [...new Set(items.map((i) => i.product.sellerId))];
    for (const sid of sellerIds) {
      await this.notifications.create({
        userId: sid,
        type: 'new_order_for_seller',
        title: 'New order received',
        body: `Order ${order.orderNumber} includes ${items.filter((i) => i.product.sellerId === sid).length} item(s) from your store.`,
        link: `/seller/orders`,
      });
    }
  }
}
