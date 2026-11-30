import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { config } from '../../config/env';
import { Request, Response } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { Observable } from 'rxjs';

interface RateLimitMetadata {
  points: number;
  durationSeconds: number;
}

const limiterCache = new Map<string, RateLimiterMemory>();

function getLimiter(points: number, durationSeconds: number, route: string): RateLimiterMemory {
  const key = `${points}:${durationSeconds}:${route}`;
  let limiter = limiterCache.get(key);
  if (!limiter) {
    limiter = new RateLimiterMemory({
      points,
      duration: durationSeconds,
      blockDuration: durationSeconds * 2,
    });
    limiterCache.set(key, limiter);
  }
  return limiter;
}

function decodeJwtSub(token: string): string | undefined {
  const parts = token.split('.');
  if (parts.length !== 3) return undefined;
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  let json: string;
  try {
    json = Buffer.from(base64, 'base64').toString('utf8');
  } catch {
    return undefined;
  }
  const obj = JSON.parse(json);
  if (obj && obj.sub) return String(obj.sub);
  if (obj && obj.id) return String(obj.id);
  return undefined;
}

function extractUserSub(request: Request): string | undefined {
  const user = (request as any).user;
  if (user && (user.sub ?? user.id)) {
    return String(user.sub ?? user.id);
  }
  try {
    const auth = request.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
    if (token) return decodeJwtSub(token);
  } catch {
    /* ignore malformed tokens */
  }
  return undefined;
}

function rateLimit429(response: Response, retryAfter: number): never {
  response.setHeader('Retry-After', String(Math.max(retryAfter, 1)));
  throw new HttpException(
    {
      statusCode: 429,
      message: 'Too many requests. Please slow down and try again later.',
      error: 'Rate limit exceeded',
    },
    429,
  );
}

function isExemptPath(url: string): boolean {
  const path = url.split('?')[0];
  return path === '/health' || path.startsWith('/uploads/');
}

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    if (!config.rateLimitEnabled) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    if (isExemptPath(request.url)) {
      return next.handle();
    }

    const meta =
      this.reflector.get<RateLimitMetadata>('rateLimit', context.getHandler()) ??
      this.reflector.get<RateLimitMetadata>('rateLimit', context.getClass()) ??
      null;
    const multiMeta =
      this.reflector.get<RateLimitMetadata[]>('rateLimits', context.getHandler()) ??
      this.reflector.get<RateLimitMetadata[]>('rateLimits', context.getClass()) ??
      null;

    const route = request.route?.path ?? request.url;
    const ip = request.ip ?? request.socket?.remoteAddress ?? 'unknown';
    const sub = extractUserSub(request);

    const allLimits: RateLimitMetadata[] = [];
    if (meta) allLimits.push(meta);
    if (multiMeta) allLimits.push(...multiMeta);

    // Per-authenticated-user (fall back to IP for guests) per-route limiters.
    for (const limit of allLimits) {
      const userKey = sub ? `rate_limit:user:${sub}:${route}` : `rate_limit:ip:${ip}:${route}`;
      const limiter = getLimiter(limit.points, limit.durationSeconds, route);
      try {
        await limiter.consume(userKey, 1);
      } catch (err: any) {
        const retryAfter = Math.ceil((err?.msBeforeNext ?? 0) / 1000);
        rateLimit429(response, retryAfter);
      }
    }

    // Global IP limiter (separate from per-route buckets).
    const globalLimiter = getLimiter(config.rateLimitGlobalPerMin, 60, 'global');
    try {
      await globalLimiter.consume(`rate_limit:global:ip:${ip}`, 1);
    } catch (err: any) {
      const retryAfter = Math.ceil((err?.msBeforeNext ?? 0) / 1000);
      rateLimit429(response, retryAfter);
    }

    return next.handle();
  }
}
