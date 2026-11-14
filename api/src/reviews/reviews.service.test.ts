import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

const mockPrisma = {
  product: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  review: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    aggregate: jest.fn(),
  },
  orderItem: {
    findFirst: jest.fn(),
  },
  $transaction: jest.fn(),
} as any;

const mockNotifications = {
  create: jest.fn(),
} as any;

describe('ReviewsService - review eligibility', () => {
  const service = new ReviewsService(mockPrisma, mockNotifications);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects rating outside 1-5 range', async () => {
    mockPrisma.product.findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1' });

    await expect(
      service.create('u1', 'p1', { rating: 0, comment: 'bad' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.create('u1', 'p1', { rating: 6, comment: 'bad' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when product does not exist', async () => {
    mockPrisma.product.findUnique.mockResolvedValue(null);

    await expect(
      service.create('u1', 'missing', { rating: 5, comment: 'great' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects duplicate review for same product by same user', async () => {
    mockPrisma.product.findUnique.mockResolvedValue({ id: 'p1', sellerId: 's1' });
    mockPrisma.review.findUnique.mockResolvedValue({
      id: 'r1',
      userId: 'u1',
      productId: 'p1',
    });

    await expect(
      service.create('u1', 'p1', { rating: 5, comment: 'again' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('sets isVerifiedPurchase true when user has DELIVERED paid order item', async () => {
    const product = { id: 'p1', sellerId: 's1', name: 'Test Product' };
    mockPrisma.product.findUnique.mockResolvedValue(product);
    mockPrisma.review.findUnique.mockResolvedValue(null);
    mockPrisma.orderItem.findFirst.mockResolvedValue({
      id: 'oi1',
      productId: 'p1',
      fulfillmentStatus: 'DELIVERED',
    });

    mockPrisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        review: {
          create: jest.fn().mockResolvedValue({ id: 'r1' }),
          aggregate: jest.fn().mockResolvedValue({ _avg: { rating: 5 }, _count: 1 }),
        },
        product: { update: jest.fn().mockResolvedValue({}) },
        notifications: { create: jest.fn() },
      } as any;
      return cb(tx);
    });

    const result = await service.create('u1', 'p1', { rating: 5, comment: 'great' });

    expect(mockPrisma.orderItem.findFirst).toHaveBeenCalledWith({
      where: {
        productId: 'p1',
        order: { userId: 'u1', status: 'DELIVERED', paymentStatus: 'PAID' },
        fulfillmentStatus: 'DELIVERED',
      },
    });
  });

  it('sets isVerifiedPurchase false when no DELIVERED order item exists', async () => {
    const product = { id: 'p1', sellerId: 's1', name: 'Test Product' };
    mockPrisma.product.findUnique.mockResolvedValue(product);
    mockPrisma.review.findUnique.mockResolvedValue(null);
    mockPrisma.orderItem.findFirst.mockResolvedValue(null);

    mockPrisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        review: {
          create: jest.fn().mockResolvedValue({ id: 'r1', isVerifiedPurchase: false }),
          aggregate: jest.fn().mockResolvedValue({ _avg: { rating: 5 }, _count: 1 }),
        },
        product: { update: jest.fn().mockResolvedValue({}) },
        notifications: { create: jest.fn() },
      } as any;
      return cb(tx);
    });

    await service.create('u1', 'p1', { rating: 5, comment: 'great' });
    // findFirst should still be called - it just returns null
    expect(mockPrisma.orderItem.findFirst).toHaveBeenCalled();
  });

  it('throws NotFoundException when hiding non-existent review', async () => {
    mockPrisma.review.findUnique.mockResolvedValue(null);

    await expect(service.hide('missing', 'admin1')).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when user deletes another user review', async () => {
    const review = { id: 'r1', userId: 'other-user', productId: 'p1' };
    mockPrisma.review.findUnique.mockResolvedValue(review);

    await expect(service.delete('r1', 'u1', 'BUYER')).rejects.toThrow(NotFoundException);
  });

  it('allows ADMIN to delete any review', async () => {
    const review = { id: 'r1', userId: 'other-user', productId: 'p1' };
    mockPrisma.review.findUnique.mockResolvedValue(review);
    mockPrisma.review.delete.mockResolvedValue({ deleted: true });
    mockPrisma.review.aggregate.mockResolvedValue({ _avg: { rating: 4 }, _count: 2 });
    mockPrisma.product.update.mockResolvedValue({});

    const result = await service.delete('r1', 'u1', 'ADMIN');

    expect(result.deleted).toBe(true);
    expect(mockPrisma.review.delete).toHaveBeenCalledWith({ where: { id: 'r1' } });
  });
});
