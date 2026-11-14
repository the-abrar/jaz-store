import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
  },
  refreshToken: {
    updateMany: jest.fn(),
  },
  auditLog: {
    create: jest.fn(),
  },
  $transaction: jest.fn(),
} as any;

describe('UsersService - role guards', () => {
  const service = new UsersService(mockPrisma);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws BadRequestException when admin bans themselves', async () => {
    const admin = { id: 'a1', email: 'admin@test.com', role: Role.ADMIN };
    mockPrisma.user.findUnique.mockResolvedValue(admin);

    await expect(service.ban('a1', 'a1')).rejects.toThrow(BadRequestException);
    await expect(service.ban('a1', 'a1')).rejects.toThrow('Cannot ban yourself');
  });

  it('throws BadRequestException when banning another admin', async () => {
    const admin = { id: 'a2', email: 'admin2@test.com', role: Role.ADMIN };
    mockPrisma.user.findUnique.mockResolvedValue(admin);

    await expect(service.ban('a2', 'a1')).rejects.toThrow(BadRequestException);
    await expect(service.ban('a2', 'a1')).rejects.toThrow('Cannot ban an admin');
  });

  it('allows banning a buyer', async () => {
    const buyer = { id: 'b1', email: 'buyer@test.com', role: Role.BUYER };
    const actor = { id: 'a1', email: 'admin@test.com', role: Role.ADMIN };
    mockPrisma.user.findUnique.mockResolvedValue(buyer);
    mockPrisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        user: { update: jest.fn().mockResolvedValue({ ...buyer, role: Role.BUYER }) },
        refreshToken: { updateMany: jest.fn() },
        auditLog: { create: jest.fn() },
      } as any;
      return cb(tx);
    });

    const result = await service.ban('b1', 'a1');

    expect(result.role).toBe(Role.BUYER);
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'b1' },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('allows changing role to SELLER for non-admin', async () => {
    const user = { id: 'u1', email: 'user@test.com', role: Role.BUYER };
    mockPrisma.user.findUnique.mockResolvedValue(user);
    mockPrisma.user.update.mockResolvedValue({ ...user, role: Role.SELLER });

    const result = await service.setRole('u1', Role.SELLER);

    expect(result.role).toBe(Role.SELLER);
  });

  it('returns 404-equivalent NotFoundException when user does not exist', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(service.me('missing')).rejects.toThrow(NotFoundException);
    await expect(service.findById('missing')).rejects.toThrow(NotFoundException);
  });

  it('returns user profile for authenticated buyer', async () => {
    const buyer = {
      id: 'b1',
      email: 'buyer@test.com',
      name: 'Buyer One',
      role: Role.BUYER,
      avatar: null,
      createdAt: new Date(),
    };
    mockPrisma.user.findUnique.mockResolvedValue(buyer);

    const result = await service.me('b1');

    expect(result.email).toBe('buyer@test.com');
    expect(result.role).toBe(Role.BUYER);
  });
});

describe('UsersService - ban revokes refresh tokens', () => {
  const service = new UsersService(mockPrisma);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('revokes all refresh tokens when banning a user', async () => {
    const buyer = { id: 'b1', email: 'buyer@test.com', role: Role.BUYER };
    const actor = { id: 'a1', email: 'admin@test.com', role: Role.ADMIN };
    mockPrisma.user.findUnique.mockResolvedValue(buyer);
    mockPrisma.$transaction.mockImplementation(async (cb: any) => {
      const tx = {
        user: { update: jest.fn().mockResolvedValue(buyer) },
        refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
        auditLog: { create: jest.fn() },
      } as any;
      return cb(tx);
    });

    await service.ban('b1', 'a1');

    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'b1' },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
