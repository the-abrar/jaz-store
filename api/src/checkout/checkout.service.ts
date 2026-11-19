import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CodPaymentProvider, DemoCardPaymentProvider } from '../payment/providers';
import { calculateShipping } from '../shipping/shipping';
import { CheckoutDto, CouponValidateDto, PaymentMethod } from './dto/checkout.dto';

const IDEMPOTENCY_TTL_MS = 5 * 60 * 1000; // 5 minutes

@Injectable()
export class CheckoutService {
  constructor(
    private prisma: PrismaService,
    private codProvider: CodPaymentProvider,
    private demoCardProvider: DemoCardPaymentProvider,
    private notifications: NotificationsService,
  ) {}

  private getProvider(paymentMethod: PaymentMethod) {
    if (paymentMethod === PaymentMethod.COD) return this.codProvider;
    if (paymentMethod === PaymentMethod.DEMO_CARD) return this.demoCardProvider;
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
    const paymentResult = await provider.createPayment(total, 'LKR', {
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

    return this.prisma.$transaction(async (tx) => {
      // Decrement stock
      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      // Create order
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: dto.paymentMethod === PaymentMethod.COD ? 'PENDING' : 'PROCESSING',
          paymentStatus: dto.paymentMethod === PaymentMethod.COD ? 'UNPAID' : 'PAID',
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
              status: dto.paymentMethod === PaymentMethod.COD ? 'PENDING' : 'PROCESSING',
              note: 'Order created',
            },
          },
        },
        include: {
          items: true,
          statusHistory: true,
        },
      });

      return order;
    });
  }

  // Helper is called after transaction commits
  async notifyOrderPlaced(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return;
    await this.notifications.create({
      userId,
      type: 'order_placed',
      title: 'Order placed',
      body: `Your order ${order.orderNumber} has been placed.`,
      link: `/orders/${orderId}`,
    });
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
