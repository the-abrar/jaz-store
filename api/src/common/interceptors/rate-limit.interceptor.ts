import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { Observable } from 'rxjs';

interface RateLimitMetadata {
  points: number;
  durationSeconds: number;
}

const defaultLimits: RateLimitMetadata = { points: 5, durationSeconds: 60 };

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    const handler = context.getHandler();
    const cls = context.getClass();
    const meta = (handler as any)['rateLimit'] ?? (cls as any)['rateLimit'] ?? defaultLimits;

    const route = request.route?.path ?? request.url;
    const ip = request.ip ?? request.socket?.remoteAddress ?? 'unknown';
    const key = `rate_limit:${ip}:${route}`;

    const limiter = new RateLimiterMemory({
      points: meta.points,
      duration: meta.durationSeconds,
      blockDuration: meta.durationSeconds * 2,
    });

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
