import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrdersService } from './orders.service';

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
  $transaction: jest.fn(),
} as any;

const mockNotifications = {
  create: jest.fn(),
} as any;

describe('OrdersService - order status transitions (forward-only for sellers)', () => {
  const service = new OrdersService(mockPrisma, mockNotifications);

  const validTransitions: Record<string, string[]> = {
    PENDING: ['PROCESSING', 'CANCELLED'],
    PROCESSING: ['SHIPPED', 'CANCELLED'],
    SHIPPED: ['DELIVERED', 'CANCELLED'],
    DELIVERED: [],
    CANCELLED: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    ['PENDING', 'PROCESSING'],
    ['PENDING', 'CANCELLED'],
    ['PROCESSING', 'SHIPPED'],
    ['PROCESSING', 'CANCELLED'],
    ['SHIPPED', 'DELIVERED'],
    ['SHIPPED', 'CANCELLED'],
  ])('allows transition from %s to %s', async (from, to) => {
    const order = {
      id: 'o1',
      status: from,
      orderNumber: 'JZ-001',
      userId: 'u1',
      items: [],
    };
    mockPrisma.order.findUnique.mockResolvedValue(order);
    mockPrisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        order: { update: jest.fn().mockResolvedValue({ ...order, status: to }) },
        orderItem: { findMany: jest.fn().mockResolvedValue([]) },
        auditLog: { create: jest.fn() },
        notifications: { create: jest.fn() },
      } as any;
      return cb(tx);
    });

    await service.updateOrderStatus('o1', 'admin1', { status: to });
    expect(mockPrisma.order.update).toHaveBeenCalledWith({
      where: { id: 'o1' },
      data: {
        status: to,
        statusHistory: { create: { status: to, note: 'Order status updated by admin' } },
      },
      include: {
        items: { include: { product: { include: { images: true } } } },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
  });

  it.each([
    ['PENDING', 'DELIVERED'],
    ['PROCESSING', 'PENDING'],
    ['SHIPPED', 'PENDING'],
    ['DELIVERED', 'PROCESSING'],
    ['DELIVERED', 'SHIPPED'],
    ['CANCELLED', 'PENDING'],
    ['CANCELLED', 'PROCESSING'],
    ['CANCELLED', 'SHIPPED'],
    ['CANCELLED', 'DELIVERED'],
  ])('rejects backward transition from %s to %s', async (from, to) => {
    const order = { id: 'o1', status: from, orderNumber: 'JZ-001', userId: 'u1', items: [] };
    mockPrisma.order.findUnique.mockResolvedValue(order);

    await expect(service.updateOrderStatus('o1', 'admin1', { status: to })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when order does not exist', async () => {
    mockPrisma.order.findUnique.mockResolvedValue(null);

    await expect(
      service.updateOrderStatus('missing', 'admin1', { status: 'PROCESSING' }),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('OrdersService - stock restore on cancel', () => {
  const service = new OrdersService(mockPrisma, mockNotifications);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('increments stock for each cancelled order item', async () => {
    const order = {
      id: 'o1',
      status: 'PENDING',
      userId: 'u1',
      items: [
        { id: 'i1', productId: 'p1', quantity: 3 },
        { id: 'i2', productId: 'p2', quantity: 2 },
      ],
    };
    mockPrisma.order.findUnique.mockResolvedValue(order);
    mockPrisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        product: { update: jest.fn().mockResolvedValue({}) },
        order: { update: jest.fn().mockResolvedValue(order) },
        orderItem: { findMany: jest.fn().mockResolvedValue(order.items) },
      } as any;
      return cb(tx);
    });

    await service.cancel('o1', 'u1', 'BUYER');

    // Verify stock was incremented for each item
    expect(mockPrisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { stock: { increment: 3 } },
    });
    expect(mockPrisma.product.update).toHaveBeenCalledWith({
      where: { id: 'p2' },
      data: { stock: { increment: 2 } },
    });
    expect(mockPrisma.product.update).toHaveBeenCalledTimes(2);
  });

  it('rejects cancel for DELIVERED order', async () => {
    const order = { id: 'o1', status: 'DELIVERED', userId: 'u1', items: [] };
    mockPrisma.order.findUnique.mockResolvedValue(order);

    await expect(service.cancel('o1', 'u1', 'BUYER')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('prevents cross-user access (buyer accessing another buyer order)', async () => {
    const order = { id: 'o1', status: 'PENDING', userId: 'other-user', items: [] };
    mockPrisma.order.findUnique.mockResolvedValue(order);

    await expect(service.cancel('o1', 'buyer1', 'BUYER')).rejects.toThrow(NotFoundException);
  });
});
