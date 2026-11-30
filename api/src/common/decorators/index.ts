import { SetMetadata } from '@nestjs/common';
import type { Role } from '@prisma/client';

export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export const Public = () => SetMetadata('isPublic', true);
export const RateLimit = (points: number, durationSeconds: number) =>
  SetMetadata('rateLimit', { points, durationSeconds });
export const RateLimits = (...limits: Array<{ points: number; durationSeconds: number }>) =>
  SetMetadata('rateLimits', limits);
export { IsStrongPassword } from './password-strength.decorator';
