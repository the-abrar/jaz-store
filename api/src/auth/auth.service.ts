import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { Response } from 'express';
import { PrismaService } from '../common/prisma/prisma.service';
import { config } from '../config/env';
import { MailService } from '../mail/mail.service';
import { passwordResetEmail, welcomeEmail } from '../mail/templates';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

interface TokenPayload {
  sub: string;
  email: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mail: MailService,
  ) {}

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, config.bcryptSaltRounds);
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return null;

    // Check lockout
    if (user.lockoutUntil && user.lockoutUntil > new Date()) {
      return null;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      await this.recordFailedLogin(user.id);
      return null;
    }

    // Successful login: reset failed attempts and lockout
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockoutUntil: null },
    });

    const { password: _password, ...rest } = user;
    return rest;
  }

  private async recordFailedLogin(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const attempts = (user?.failedLoginAttempts ?? 0) + 1;
    const data: any = { failedLoginAttempts: attempts };
    if (attempts >= MAX_FAILED_LOGINS) {
      data.lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    }
    await this.prisma.user.update({ where: { id: userId }, data });
  }

  async register(dto: RegisterDto, res: Response) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: await this.hashPassword(dto.password),
        name: dto.name,
        role: Role.BUYER,
      },
    });
    const { subject, html, text } = welcomeEmail(user.name);
    void this.mail.sendMail({ to: user.email, subject, html, text }).catch(() => undefined);
    return this.issueTokens(user, res, 201);
  }

  async login(dto: LoginDto, res: Response) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check lockout
    if (user.lockoutUntil && user.lockoutUntil > new Date()) {
      throw new UnauthorizedException('Account temporarily locked. Try again later.');
    }

    // Banned users cannot log in
    if (user.banned) {
      throw new UnauthorizedException('Account is banned. Contact support.');
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      await this.recordFailedLogin(user.id);
      throw new UnauthorizedException('Invalid email or password');
    }

    // Successful login: reset failed attempts and lockout
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockoutUntil: null },
    });

    return this.issueTokens(user, res, 200);
  }

  async refresh(refreshToken: string | undefined, res: Response) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }
    let payload: any;
    try {
      payload = this.jwt.verify(refreshToken, {
        secret: config.jwtRefreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const record = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });
    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token revoked or expired');
    }

    await this.prisma.refreshToken.update({
      where: { token: refreshToken },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: record.userId },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (user.banned) {
      throw new UnauthorizedException('Account is banned. Contact support.');
    }
    return this.issueTokens(user, res, 200);
  }

  async logout(refreshToken: string | undefined, res: Response) {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie('refresh_token', {
      path: '/',
      sameSite: config.cookieSameSite,
      secure: config.cookieSecure,
      domain: config.cookieDomain,
    });
    return res.status(200).json({ message: 'Logged out' });
  }

  async requestPasswordReset(email: string) {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: normalized } });

    // Always return the same response to avoid account enumeration.
    if (!user) {
      return { message: 'If an account exists for this email, a reset link has been sent.' };
    }

    const rawToken = randomUUID();
    const tokenHash = await bcrypt.hash(rawToken, 10);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        token: `pwdreset:${tokenHash}`,
        userId: user.id,
        expiresAt,
      },
    });

    const resetUrl = `${config.webUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(user.email)}`;
    const { subject, html, text } = passwordResetEmail({ name: user.name, resetUrl });
    void this.mail.sendMail({ to: user.email, subject, html, text }).catch(() => undefined);

    return { message: 'If an account exists for this email, a reset link has been sent.' };
  }

  async resetPassword(email: string, token: string, newPassword: string) {
    const normalized = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const candidates = await this.prisma.refreshToken.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        token: { startsWith: 'pwdreset:' },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    let matchedId: string | null = null;
    for (const record of candidates) {
      const hashValue = record.token.slice('pwdreset:'.length);
      const ok = await bcrypt.compare(token, hashValue);
      if (ok) {
        matchedId = record.id;
        break;
      }
    }

    if (!matchedId) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          password: await this.hashPassword(newPassword),
          failedLoginAttempts: 0,
          lockoutUntil: null,
        },
      }),
      this.prisma.refreshToken.update({
        where: { id: matchedId },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, token: { startsWith: 'pwdreset:' }, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password reset successful' };
  }

  private async issueTokens(user: any, res: Response, statusCode: number) {
    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const accessToken = this.jwt.sign(payload, {
      secret: config.jwtAccessSecret,
      expiresIn: config.jwtAccessExpiresIn as JwtSignOptions['expiresIn'],
    });
    const refreshToken = this.jwt.sign(payload, {
      secret: config.jwtRefreshSecret,
      expiresIn: config.jwtRefreshExpiresIn as JwtSignOptions['expiresIn'],
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: { token: refreshToken, userId: user.id, expiresAt },
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      sameSite: config.cookieSameSite,
      secure: config.cookieSecure,
      domain: config.cookieDomain,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const { password, ...userWithoutPassword } = user;
    res.status(statusCode).json({ user: userWithoutPassword, accessToken });
    return { user: userWithoutPassword, accessToken };
  }
}
