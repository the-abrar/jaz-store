import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateMe(userId: string, data: { name?: string; avatar?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, email: true, name: true, role: true, avatar: true },
    });
  }

  async list() {
    return this.prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, avatar: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async setRole(id: string, role: string) {
    return this.prisma.user.update({
      where: { id },
      data: { role: role as Role },
      select: { id: true, email: true, role: true },
    });
  }

  async ban(id: string, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.id === adminId) {
      throw new BadRequestException('Cannot ban yourself');
    }
    if (user.role === Role.ADMIN) {
      throw new BadRequestException('Cannot ban an admin');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { role: Role.BUYER, banned: true, bannedAt: new Date() },
      });

      // Revoke all refresh tokens
      await tx.refreshToken.updateMany({
        where: { userId: id },
        data: { revokedAt: new Date() },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: 'user_ban',
          entity: 'User',
          entityId: id,
          metadata: { previousRole: user.role, newRole: Role.BUYER },
        },
      });

      return updated;
    });
  }

  async unban(id: string, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id },
      data: { role: Role.BUYER, banned: false, bannedAt: null },
    });
  }
}
