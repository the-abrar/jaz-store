import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ApplySellerDto, SellerReviewDto, UpdateSellerProfileDto } from './dto/seller-profile.dto';
import { MailService } from '../mail/mail.service';
import { sellerApplicationStatusEmail } from '../mail/templates';
import { config } from '../config/env';

@Injectable()
export class SellerProfileService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private mail: MailService,
  ) {}

  async apply(userId: string, dto: ApplySellerDto) {
    const existing = await this.prisma.sellerProfile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new BadRequestException('Seller profile already exists');
    }

    const slug = dto.storeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const existingSlug = await this.prisma.sellerProfile.findUnique({
      where: { slug },
    });
    if (existingSlug) {
      throw new BadRequestException('Store name already taken');
    }

    return this.prisma.sellerProfile.create({
      data: {
        userId,
        storeName: dto.storeName,
        slug,
        description: dto.description,
        phone: dto.phone,
        status: 'PENDING',
      },
    });
  }

  async getProfile(userId: string) {
    const profile = await this.prisma.sellerProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: { id: true, email: true, name: true, role: true, avatar: true },
        },
      },
    });
    if (!profile) {
      throw new NotFoundException('Seller profile not found');
    }
    return profile;
  }

  async getProfileBySlug(slug: string) {
    const profile = await this.prisma.sellerProfile.findUnique({
      where: { slug },
      include: {
        user: {
          select: { id: true, email: true, name: true, role: true, avatar: true },
        },
      },
    });
    if (!profile) {
      throw new NotFoundException('Store not found');
    }
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateSellerProfileDto) {
    const profile = await this.prisma.sellerProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new NotFoundException('Seller profile not found');
    }

    const data: any = {};
    if (dto.storeName !== undefined) {
      data.storeName = dto.storeName;
      data.slug = dto.storeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.logoUrl !== undefined) data.logoUrl = dto.logoUrl;
    if (dto.phone !== undefined) data.phone = dto.phone;

    return this.prisma.sellerProfile.update({
      where: { userId },
      data,
    });
  }

  async getAll() {
    return this.prisma.sellerProfile.findMany({
      include: {
        user: {
          select: { id: true, email: true, name: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async review(id: string, dto: SellerReviewDto, adminId: string) {
    const profile = await this.prisma.sellerProfile.findUnique({
      where: { id },
      include: { user: { select: { email: true, name: true } } },
    });
    if (!profile) {
      throw new NotFoundException('Seller profile not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedProfile = await tx.sellerProfile.update({
        where: { id },
        data: {
          status: dto.status,
          rejectionReason: dto.status === 'REJECTED' ? dto.rejectionReason : null,
        },
      });

      // If APPROVED, update user role to SELLER
      if (dto.status === 'APPROVED') {
        await tx.user.update({
          where: { id: profile.userId },
          data: { role: 'SELLER' },
        });
      }

      // Audit log
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: `seller_${dto.status.toLowerCase()}`,
          entity: 'SellerProfile',
          entityId: id,
          metadata: { status: dto.status, rejectionReason: dto.rejectionReason },
        },
      });

      // Notify seller of approval/rejection/suspension
      await this.notifications.create({
        userId: profile.userId,
        type: `seller_${dto.status.toLowerCase()}`,
        title: `Store ${dto.status.toLowerCase()}`,
        body: `Your store application has been ${dto.status.toLowerCase()}${
          dto.status === 'REJECTED' ? `: ${dto.rejectionReason}` : ''
        }`,
        link: dto.status === 'APPROVED' ? '/seller/overview' : '/seller/settings',
      });

      return updatedProfile;
    });

    if (profile.user?.email) {
      const { subject, html, text } = sellerApplicationStatusEmail({
        name: profile.user.name,
        storeName: profile.storeName,
        status: dto.status,
        reason: dto.rejectionReason ?? null,
        dashboardUrl: `${config.webUrl.replace(/\/$/, '')}${dto.status === 'APPROVED' ? '/seller/overview' : '/seller/settings'}`,
      });
      void this.mail.sendMail({ to: profile.user.email, subject, html, text }).catch(() => undefined);
    }

    return updated;
  }

  async checkCanSell(userId: string) {
    const profile = await this.prisma.sellerProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      return { canSell: false, status: null, message: 'No seller profile' };
    }
    if (profile.status === 'PENDING') {
      return { canSell: false, status: 'PENDING', message: 'Application under review' };
    }
    if (profile.status === 'REJECTED') {
      return { canSell: false, status: 'REJECTED', message: 'Application rejected' };
    }
    if (profile.status === 'SUSPENDED') {
      return { canSell: false, status: 'SUSPENDED', message: 'Account suspended' };
    }
    return { canSell: true, status: 'APPROVED', message: 'Approved' };
  }

  async getProductsBySeller(userId: string) {
    // FIXED: Return only essential fields for performance
    return this.prisma.product.findMany({
      where: { sellerId: userId },
      include: {
        category: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { orderBy: { sortOrder: 'asc' } },
        bulkOffers: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getEarnings(userId: string, dateFrom?: string, dateTo?: string) {
    const where: any = {
      items: {
        some: { product: { sellerId: userId } },
      },
    };
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: {
        items: {
          where: { product: { sellerId: userId } },
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let grossSales = 0;
    let totalUnits = 0;
    const perOrder: Array<{
      orderNumber: string;
      orderDate: Date;
      orderTotal: number;
      sellerSubtotal: number;
      commission: number;
      netEarnings: number;
      status: string;
    }> = [];

    for (const order of orders) {
      let sellerSubtotal = 0;
      let orderUnits = 0;
      for (const item of order.items) {
        const itemTotal = Number(item.price) * item.quantity;
        sellerSubtotal += itemTotal;
        orderUnits += item.quantity;
      }
      const commission = Math.round(sellerSubtotal * 0.08 * 100) / 100;
      const netEarnings = Math.round((sellerSubtotal - commission) * 100) / 100;
      grossSales += sellerSubtotal;
      totalUnits += orderUnits;

      perOrder.push({
        orderNumber: order.orderNumber,
        orderDate: order.createdAt,
        orderTotal: Number(order.total),
        sellerSubtotal,
        commission,
        netEarnings,
        status: order.status,
      });
    }

    return {
      grossSales,
      commission: Math.round(grossSales * 0.08 * 100) / 100,
      netEarnings: Math.round((grossSales - grossSales * 0.08) * 100) / 100,
      totalOrders: orders.length,
      totalUnits,
      perOrder,
    };
  }
}
