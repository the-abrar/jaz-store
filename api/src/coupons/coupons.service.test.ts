import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CouponsService } from './coupons.service';

const mockPrisma = {
  coupon: {
    findUnique: jest.fn() as any,
    findMany: jest.fn() as any,
    create: jest.fn() as any,
    update: jest.fn() as any,
    delete: jest.fn() as any,
  },
};

describe('CouponsService - validate', () => {
  const service = new CouponsService(mockPrisma as any);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns coupon when active and within date range', async () => {
    const now = new Date();
    const coupon = {
      id: 'c1',
      code: 'WELCOME10',
      type: 'PERCENT',
      value: 10,
      minPurchase: 500,
      maxDiscount: 500,
      usageLimit: 100,
      usedCount: 0,
      isActive: true,
      startsAt: new Date(now.getTime() - 86400000),
      expiresAt: new Date(now.getTime() + 86400000),
    };
    mockPrisma.coupon.findUnique.mockResolvedValue(coupon);

    const result = await service.validate('WELCOME10');
    expect(result).toEqual(coupon);
    expect(mockPrisma.coupon.findUnique).toHaveBeenCalledWith({ where: { code: 'WELCOME10' } });
  });

  it('throws NotFoundException when coupon does not exist', async () => {
    mockPrisma.coupon.findUnique.mockResolvedValue(null);

    await expect(service.validate('NOPE')).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException when coupon is inactive', async () => {
    const now = new Date();
    const coupon = {
      id: 'c1',
      code: 'EXPIRED',
      type: 'PERCENT',
      value: 10,
      minPurchase: 500,
      maxDiscount: 500,
      usageLimit: 100,
      usedCount: 0,
      isActive: false,
      startsAt: new Date(now.getTime() - 86400000),
      expiresAt: new Date(now.getTime() + 86400000),
    };
    mockPrisma.coupon.findUnique.mockResolvedValue(coupon);

    await expect(service.validate('EXPIRED')).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when coupon usage limit reached', async () => {
    const now = new Date();
    const coupon = {
      id: 'c1',
      code: 'FREE50',
      type: 'FIXED',
      value: 50,
      minPurchase: 0,
      maxDiscount: 50,
      usageLimit: 10,
      usedCount: 10,
      isActive: true,
      startsAt: new Date(now.getTime() - 86400000),
      expiresAt: new Date(now.getTime() + 86400000),
    };
    mockPrisma.coupon.findUnique.mockResolvedValue(coupon);

    await expect(service.validate('FREE50')).rejects.toThrow(BadRequestException);
    await expect(service.validate('FREE50')).rejects.toThrow('Coupon usage limit reached');
  });
});
