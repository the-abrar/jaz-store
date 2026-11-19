import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async list(userId: string, role: string) {
    const where = role === 'ADMIN' ? {} : { userId };
    return this.prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, price: true, stock: true },
            },
          },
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
        refunds: true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (role !== 'ADMIN' && order.userId !== userId) {
      throw new NotFoundException('Order not found');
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
      throw new NotFoundException('Order not found');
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

  async updateFulfillment(
    orderItemId: string,
    sellerId: string,
    data: { fulfillmentStatus: string; trackingNumber?: string },
  ) {
    const item = await this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: { product: true, order: true },
    });
    if (!item) throw new NotFoundException('Order item not found');
    if (item.product.sellerId !== sellerId) {
      throw new NotFoundException('Order item not found');
    }

    const validTransitions: Record<string, string[]> = {
      PENDING: ['PROCESSING', 'CANCELLED'],
      PROCESSING: ['SHIPPED', 'CANCELLED'],
      SHIPPED: ['DELIVERED', 'CANCELLED'],
      DELIVERED: [],
      CANCELLED: [],
    };

    const currentStatus = item.fulfillmentStatus;
    const newStatus = data.fulfillmentStatus;
    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(`Invalid transition from ${currentStatus} to ${newStatus}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.orderItem.update({
        where: { id: orderItemId },
        data: {
          fulfillmentStatus: newStatus,
          trackingNumber: data.trackingNumber ?? null,
        },
      });

      // Check if all items in the order have the same final status
      const orderItems = await tx.orderItem.findMany({
        where: { orderId: item.orderId },
      });
      const statuses = orderItems.map((i) => i.fulfillmentStatus);
      const allSame = statuses.every((s) => s === newStatus);
      const allDelivered = statuses.every((s) => s === 'DELIVERED');
      const allCancelled = statuses.every((s) => s === 'CANCELLED');

      let orderStatus = item.order.status;
      if (allDelivered) {
        orderStatus = 'DELIVERED';
      } else if (allCancelled) {
        orderStatus = 'CANCELLED';
      } else if (allSame && newStatus === 'SHIPPED') {
        orderStatus = 'SHIPPED';
      } else if (allSame && newStatus === 'PROCESSING') {
        orderStatus = 'PROCESSING';
      }

      if (orderStatus !== item.order.status) {
        await tx.order.update({
          where: { id: item.orderId },
          data: {
            status: orderStatus,
            statusHistory: {
              create: {
                status: orderStatus,
                note: `Order status updated via fulfillment: ${newStatus}`,
              },
            },
          },
        });
      }

      // Notify customer when order status changes via fulfillment
      if (orderStatus !== item.order.status) {
        await this.notifications.create({
          userId: item.order.userId,
          type: 'order_status_change',
          title: 'Order status updated',
          body: `Your order ${item.order.orderNumber} is now ${orderStatus}.`,
          link: `/orders/${item.orderId}`,
        });
      }

      return updated;
    });
  }

  async updateOrderStatus(orderId: string, adminId: string, data: { status: string }) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const validTransitions: Record<string, string[]> = {
      PENDING: ['PROCESSING', 'CANCELLED'],
      PROCESSING: ['SHIPPED', 'CANCELLED'],
      SHIPPED: ['DELIVERED', 'CANCELLED'],
      DELIVERED: [],
      CANCELLED: [],
    };

    const newStatus = data.status;
    if (!validTransitions[order.status]?.includes(newStatus)) {
      throw new BadRequestException(`Invalid transition from ${order.status} to ${newStatus}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: newStatus,
          statusHistory: {
            create: { status: newStatus, note: 'Order status updated by admin' },
          },
        },
        include: {
          items: {
            include: { product: { include: { images: true } } },
          },
          statusHistory: { orderBy: { createdAt: 'desc' } },
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'order_status_change',
          entity: 'Order',
          entityId: orderId,
          metadata: { previousStatus: order.status, newStatus },
        },
      });

      // Notify customer of order status change
      await this.notifications.create({
        userId: order.userId,
        type: 'order_status_change',
        title: 'Order status updated',
        body: `Your order ${order.orderNumber} is now ${newStatus}.`,
        link: `/orders/${orderId}`,
      });

      return updated;
    });
  }
}
