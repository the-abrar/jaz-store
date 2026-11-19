import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RefundStatus } from './dto/refund.dto';
import { RefundService } from './refund.service';

const mockPrisma = {
  order: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  orderItem: {
    findMany: jest.fn(),
  },
  product: {
    update: jest.fn(),
  },
  refund: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findMany: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  $transaction: jest.fn(),
} as any;

const mockNotifications = {
  create: jest.fn(),
} as any;

describe('RefundsService - refund flow restores stock', () => {
  const service = new RefundService(mockPrisma, mockNotifications);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('creates refund request for DELIVERED paid order', async () => {
    const order = {
      id: 'o1',
      userId: 'u1',
      status: 'DELIVERED',
      paymentStatus: 'PAID',
      total: 100,
      items: [{ id: 'i1', productId: 'p1', quantity: 2 }],
    };
    mockPrisma.order.findUnique.mockResolvedValue(order);
    mockPrisma.refund.findFirst.mockResolvedValue(null);
    mockPrisma.refund.create.mockResolvedValue({
      id: 'r1',
      orderId: 'o1',
      userId: 'u1',
      amount: 50,
      reason: 'Product damaged',
      status: RefundStatus.REQUESTED,
      order,
      user: { id: 'u1', email: 'b@test.com', name: 'Buyer' },
    });

    const result = await service.create('u1', {
      orderId: 'o1',
      amount: 50,
      reason: 'Product damaged',
    });

    expect(result.status).toBe(RefundStatus.REQUESTED);
    expect(result.amount).toBe(50);
  });

  it('throws BadRequestException when order is not DELIVERED', async () => {
    const order = {
      id: 'o1',
      userId: 'u1',
      status: 'PENDING',
      paymentStatus: 'PAID',
      total: 100,
      items: [],
    };
    mockPrisma.order.findUnique.mockResolvedValue(order);

    await expect(service.create('u1', { orderId: 'o1', amount: 50, reason: 'x' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when order does not exist', async () => {
    mockPrisma.order.findUnique.mockResolvedValue(null);

    await expect(
      service.create('u1', { orderId: 'missing', amount: 50, reason: 'x' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('prevents cross-user access (buyer refunding another buyer order)', async () => {
    const order = {
      id: 'o1',
      userId: 'other-user',
      status: 'DELIVERED',
      paymentStatus: 'PAID',
      total: 100,
      items: [],
    };
    mockPrisma.order.findUnique.mockResolvedValue(order);

    await expect(
      service.create('buyer1', { orderId: 'o1', amount: 50, reason: 'x' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('restores stock for each order item when refund is APPROVED', async () => {
    const refund = {
      id: 'r1',
      orderId: 'o1',
      userId: 'u1',
      amount: 50,
      status: RefundStatus.REQUESTED,
    };
    const orderItems = [
      { id: 'i1', productId: 'p1', quantity: 2 },
      { id: 'i2', productId: 'p2', quantity: 1 },
    ];

    mockPrisma.refund.findUnique.mockResolvedValue({ ...refund, order: { orderNumber: 'o1' } });
    mockPrisma.orderItem.findMany.mockResolvedValue(orderItems);
    mockPrisma.refund.update.mockResolvedValue({
      ...refund,
      order: { orderNumber: 'o1' },
      status: RefundStatus.APPROVED,
    });
    mockPrisma.product.update.mockResolvedValue({});
    mockPrisma.order.update.mockResolvedValue({});
    mockPrisma.$transaction.mockImplementation(async (cb: any) => cb(mockPrisma));

    const result = await service.review('r1', { status: RefundStatus.APPROVED }, 'admin1');

    expect(result.status).toBe(RefundStatus.APPROVED);
    // Verify stock was restored for each item
    expect(mockPrisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { stock: { increment: 2 } },
    });
    expect(mockPrisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p2' },
      data: { stock: { increment: 1 } },
    });
    expect(mockPrisma.product.update).toHaveBeenCalledTimes(2);
  });

  it('throws BadRequestException when refund already processed', async () => {
    const refund = { id: 'r1', status: RefundStatus.APPROVED };
    mockPrisma.refund.findUnique.mockResolvedValue({ ...refund, order: { orderNumber: 'o1' } });

    await expect(service.review('r1', { status: RefundStatus.REJECTED }, 'admin1')).rejects.toThrow(
      BadRequestException,
    );
  });
});
