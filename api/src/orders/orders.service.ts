import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string, role: string) {
    const where = role === 'ADMIN' ? {} : { userId };
    return this.prisma.order.findMany({
      where,
      include: {
        items: {
          include: { product: { include: { images: true } } },
        },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, userId: string, role: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: { product: { include: { images: true } } },
        },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (role !== 'ADMIN' && order.userId !== userId) {
      throw new BadRequestException('Not your order');
    }
    return order;
  }

  async cancel(id: string, userId: string, role: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (role !== 'ADMIN' && order.userId !== userId) {
      throw new BadRequestException('Not your order');
    }
    if (!['PENDING', 'PROCESSING'].includes(order.status)) {
      throw new BadRequestException('Order cannot be cancelled');
    }

    return this.prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      return tx.order.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          statusHistory: {
            create: { status: 'CANCELLED', note: 'Cancelled by customer' },
          },
        },
        include: {
          items: {
            include: { product: { include: { images: true } } },
          },
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      });
    });
  }
}
