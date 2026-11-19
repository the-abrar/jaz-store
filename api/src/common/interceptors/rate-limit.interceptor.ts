import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { Observable } from 'rxjs';

interface RateLimitMetadata {
  points: number;
  durationSeconds: number;
}

const defaultLimits: RateLimitMetadata = { points: 5, durationSeconds: 60 };

// Limiter instances are shared across requests (keyed by points:duration).
// Creating one per request would reset the counter every time and never
// produce 429 responses.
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
  // Prefer the user already attached by the JwtAuthGuard.
  const user = (request as any).user;
  if (user && (user.sub ?? user.id)) {
    return String(user.sub ?? user.id);
  }
  // Fallback: decode the bearer token without verification so that per-user
  // keying works regardless of when the guard populates request.user.
  try {
    const auth = request.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
    if (token) return decodeJwtSub(token);
  } catch {
    /* ignore malformed tokens */
  }
  return undefined;
}

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    const meta =
      this.reflector.get<RateLimitMetadata>('rateLimit', context.getHandler()) ??
      this.reflector.get<RateLimitMetadata>('rateLimit', context.getClass()) ??
      defaultLimits;

    const route = request.route?.path ?? request.url;
    const ip = request.ip ?? request.socket?.remoteAddress ?? 'unknown';
    const sub = extractUserSub(request);
    // Per authenticated user (fall back to IP for guests), separate from the
    // global limiter; keyed per route so each route has its own bucket.
    const key = sub ? `rate_limit:user:${sub}:${route}` : `rate_limit:ip:${ip}:${route}`;

    // Limiter instances are shared per (points, duration, route) so that
    // routes with identical limits still get independent buckets.
    const limiter = getLimiter(meta.points, meta.durationSeconds, route);

    try {
      await limiter.consume(key, 1);
    } catch (err: any) {
      const retryAfter = Math.ceil((err?.msBeforeNext ?? 0) / 1000);
      response.setHeader('Retry-After', String(Math.max(retryAfter, 1)));
      throw new HttpException(
        { statusCode: 429, message: 'Too many requests', error: 'Rate limit exceeded' },
        429,
      );
    }

    return next.handle();
  }
}
