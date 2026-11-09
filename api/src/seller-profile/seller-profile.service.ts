import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ApplySellerDto, SellerReviewDto, UpdateSellerProfileDto } from './dto/seller-profile.dto';

@Injectable()
export class SellerProfileService {
  constructor(private prisma: PrismaService) {}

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
    });
    if (!profile) {
      throw new NotFoundException('Seller profile not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.sellerProfile.update({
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

      return updated;
    });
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
}
