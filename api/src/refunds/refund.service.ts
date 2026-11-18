import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateRefundDto, RefundStatus, ReviewRefundDto } from './dto/refund.dto';

@Injectable()
export class RefundService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async create(userId: string, dto: CreateRefundDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.userId !== userId) {
      throw new NotFoundException('Order not found');
    }
    if (order.status !== 'DELIVERED') {
      throw new BadRequestException('Only delivered orders can be refunded');
    }
    if (order.paymentStatus !== 'PAID') {
      throw new BadRequestException('Only paid orders can be refunded');
    }

    const existing = await this.prisma.refund.findFirst({
      where: { orderId: dto.orderId },
    });
    if (existing) {
      throw new BadRequestException('A refund request already exists for this order');
    }

    const amount = dto.amount > Number(order.total) ? Number(order.total) : dto.amount;

    return this.prisma.refund.create({
      data: {
        orderId: dto.orderId,
        userId,
        amount,
        reason: dto.reason,
        status: RefundStatus.REQUESTED,
      },
      include: {
        order: true,
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }

  async notifyRefundRequested(refundId: string) {
    const refund = await this.prisma.refund.findUnique({
      where: { id: refundId },
      include: { order: true },
    });
    if (!refund) return;
    // Notify admins
    const admins = await this.prisma.user.findMany({ where: { role: 'ADMIN' } });
    for (const admin of admins) {
      await this.notifications.create({
        userId: admin.id,
        type: 'refund_update',
        title: 'Refund requested',
        body: `Order ${refund.order.orderNumber} refund requested for ${refund.amount}.`,
        link: `/admin/refunds`,
      });
    }
  }

  async list() {
    return this.prisma.refund.findMany({
      include: {
        order: { include: { user: { select: { id: true, email: true, name: true } } } },
        user: { select: { id: true, email: true, name: true } },
        handledBy: { select: { id: true, email: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async review(id: string, dto: ReviewRefundDto, adminId: string) {
    const refund = await this.prisma.refund.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!refund) {
      throw new NotFoundException('Refund not found');
    }
    if (refund.status !== RefundStatus.REQUESTED) {
      throw new BadRequestException('Refund request has already been processed');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.refund.update({
        where: { id },
        data: {
          status: dto.status,
          handledById: adminId,
          handledAt: new Date(),
        },
        include: {
          order: true,
          user: { select: { id: true, email: true, name: true } },
          handledBy: { select: { id: true, email: true, name: true } },
        },
      });

      if (dto.status === RefundStatus.APPROVED || dto.status === RefundStatus.REFUNDED) {
        // Restore stock for order items
        const orderItems = await tx.orderItem.findMany({
          where: { orderId: refund.orderId },
        });
        for (const item of orderItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }

        // Update order status and payment status
        await tx.order.update({
          where: { id: refund.orderId },
          data: {
            status: 'REFUNDED',
            paymentStatus: 'REFUNDED',
            statusHistory: {
              create: { status: 'REFUNDED', note: 'Refund approved by admin' },
            },
          },
        });
      }

      // Audit log
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: `refund_${dto.status.toLowerCase()}`,
          entity: 'Refund',
          entityId: id,
          metadata: { status: dto.status, orderId: refund.orderId, amount: refund.amount },
        },
      });

      // Notify customer of refund decision
      await this.notifications.create({
        userId: refund.userId,
        type: 'refund_update',
        title: `Refund ${dto.status.toLowerCase()}`,
        body: `Your refund for order ${refund.order.orderNumber} has been ${dto.status.toLowerCase()}.`,
        link: `/orders/${refund.orderId}`,
      });

      return updated;
    });
  }
}
