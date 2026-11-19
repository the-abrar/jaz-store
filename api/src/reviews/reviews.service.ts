import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

interface ReviewImageInput {
  url: string;
  alt?: string;
  sortOrder?: number;
}

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async listByProduct(
    productId: string,
    {
      page = 1,
      limit = 10,
      sort = 'newest',
    }: { page?: number; limit?: number; sort?: string } = {},
  ) {
    const take = Math.min(Math.max(limit, 1), 50);
    const skip = (Math.max(page, 1) - 1) * take;

    let orderBy: any = { createdAt: 'desc' };
    if (sort === 'highest') orderBy = { rating: 'desc', createdAt: 'desc' };
    if (sort === 'lowest') orderBy = { rating: 'asc', createdAt: 'desc' };

    const [reviews, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where: { productId, isApproved: true, isHidden: false },
        include: {
          user: { select: { name: true, avatar: true } },
          images: { orderBy: { sortOrder: 'asc' } },
        },
        orderBy,
        skip,
        take,
      }),
      this.prisma.review.count({ where: { productId, isApproved: true, isHidden: false } }),
    ]);

    return { reviews, total, page: Math.max(page, 1), limit: take, pages: Math.ceil(total / take) };
  }

  async create(
    userId: string,
    productId: string,
    data: { rating: number; title?: string; comment?: string; images?: ReviewImageInput[] },
  ) {
    if (data.rating < 1 || data.rating > 5)
      throw new BadRequestException('Rating must be between 1 and 5');
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('Product not found');

    const images = data.images ?? [];
    const existing = await this.prisma.review.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    if (existing) throw new BadRequestException('You already reviewed this product');

    // Verified purchase: user has a DELIVERED order item for this product
    const deliveredOrderItem = await this.prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId, status: 'DELIVERED', paymentStatus: 'PAID' },
        fulfillmentStatus: 'DELIVERED',
      },
    });
    if (!deliveredOrderItem) {
      throw new ForbiddenException('You can only review products you have received');
    }
    const isVerifiedPurchase = Boolean(deliveredOrderItem);

    return this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          ...data,
          userId,
          productId,
          isVerifiedPurchase,
          images:
            images.length > 0
              ? {
                  create: images.map((img) => ({
                    url: img.url,
                    alt: img.alt,
                    sortOrder: img.sortOrder ?? 0,
                  })),
                }
              : undefined,
        },
        include: { images: true, user: { select: { name: true, avatar: true } } },
      });

      // Update product rating aggregate
      const stats = await tx.review.aggregate({
        where: { productId, isApproved: true, isHidden: false },
        _avg: { rating: true },
        _count: true,
      });
      await tx.product.update({
        where: { id: productId },
        data: {
          averageRating: stats._avg.rating
            ? Math.round((stats._avg.rating as number) * 100) / 100
            : null,
          reviewCount: stats._count,
        },
      });

      // Notify seller of new review
      await this.notifications.create({
        userId: product.sellerId,
        type: 'new_review_seller',
        title: 'New review received',
        body: `Your product "${product.name}" received a ${data.rating}-star review.`,
        link: `/seller/products`,
      });

      return review;
    });
  }

  async reply(reviewId: string, sellerId: string, reply: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: { product: true },
    });
    if (!review) throw new NotFoundException('Review not found');
    if (review.product.sellerId !== sellerId) {
      throw new NotFoundException('Review not found');
    }
    if (review.sellerReply) {
      throw new BadRequestException('Seller already replied to this review');
    }

    return this.prisma.review.update({
      where: { id: reviewId },
      data: {
        sellerReply: reply,
        sellerRepliedAt: new Date(),
      },
      include: { images: true, user: { select: { name: true, avatar: true } } },
    });
  }

  async hide(reviewId: string, adminId: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id: reviewId },
        data: { isHidden: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'review_hide',
          entity: 'Review',
          entityId: reviewId,
          metadata: { productId: review.productId },
        },
      });

      // Recompute product rating aggregate
      const stats = await tx.review.aggregate({
        where: { productId: review.productId, isApproved: true, isHidden: false },
        _avg: { rating: true },
        _count: true,
      });
      await tx.product.update({
        where: { id: review.productId },
        data: {
          averageRating: stats._avg.rating
            ? Math.round((stats._avg.rating as number) * 100) / 100
            : null,
          reviewCount: stats._count,
        },
      });

      return updated;
    });
  }

  async voteHelpful(reviewId: string, userId: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found');
    return this.prisma.review.update({
      where: { id: reviewId },
      data: { helpfulCount: { increment: 1 } },
    });
  }

  async delete(reviewId: string, userId: string, role: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found');
    if (role !== 'ADMIN' && review.userId !== userId) {
      throw new NotFoundException('Review not found');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });

      const stats = await tx.review.aggregate({
        where: { productId: review.productId, isApproved: true, isHidden: false },
        _avg: { rating: true },
        _count: true,
      });
      await tx.product.update({
        where: { id: review.productId },
        data: {
          averageRating: stats._avg.rating
            ? Math.round((stats._avg.rating as number) * 100) / 100
            : null,
          reviewCount: stats._count,
        },
      });

      return { deleted: true };
    });
  }
}
