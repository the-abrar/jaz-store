import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string, role: string) {
    const where = role === 'ADMIN' ? {} : { userId };
    return this.prisma.order.findMany({
      where,
      include: { items: { include: { product: { include: { images: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, userId: string, role: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { include: { product: { include: { images: true } } } } },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (role !== 'ADMIN' && order.userId !== userId) {
      throw new BadRequestException('Not your order');
    }
    return order;
  }

  async createFromCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: { include: { images: true } } } } },
    });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const subtotal = cart.items.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0,
    );
    const tax = (Math.round(subtotal * 0) * 100) / 100;
    const shipping = 0;
    const discount = 0;
    const total = subtotal + tax + shipping - discount;

    const orderNumber = 'JZ-' + Math.random().toString(36).toUpperCase().slice(2, 10);

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          subtotal,
          tax,
          shipping,
          discount,
          total,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              name: item.product.name,
              sku: item.product.sku,
              quantity: item.quantity,
              price: item.product.price,
              image: item.product.images?.[0]?.url ?? null,
            })),
          },
        },
        include: { items: { include: { product: true } } },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    });
  }
}
