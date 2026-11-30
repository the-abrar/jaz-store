import { join } from 'path';
import { HttpException, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RateLimitInterceptor } from './common/interceptors/rate-limit.interceptor';
import { config, validateEnv } from './config/env';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';

async function bootstrap(): Promise<void> {
  // Fail fast on missing or insecure configuration before the server starts.
  validateEnv();

  const app = await NestFactory.create(AppModule);

  // Behind Railway's proxy: use the real client IP (X-Forwarded-For) for
  // req.ip (rate limiting) and terminate TLS at the proxy.
  (app.getHttpAdapter() as ExpressAdapter).set('trust proxy', 1);

  const allowedOrigins = config.corsOrigins;
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow same-origin / no-origin requests (curl, mobile, same-origin proxy)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Not allowed by CORS: ${origin}`));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Cache-Control'],
    exposedHeaders: ['Retry-After'],
  });

  app.use(cookieParser());

  // Security headers via helmet
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', config.apiUrl.replace(/\/+$/, '')],
          connectSrc: ["'self'", config.apiUrl.replace(/\/+$/, '')],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          frameAncestors: ["'none'"],
        },
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  // Request body size limit (1 MB)
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ limit: '1mb', extended: true }));

  // Handle body-parser size limit errors
  app.use((err: any, _req: any, res: any, next: any) => {
    if (err.type === 'entity.too.large') {
      return res.status(413).json({
        statusCode: 413,
        timestamp: new Date().toISOString(),
        path: _req.url,
        message: 'Request body too large',
        error: 'Payload Too Large',
      });
    }
    next(err);
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      exceptionFactory: (errors) => {
        const messages = errors.flatMap((err) => Object.values(err.constraints ?? {}));
        throw new HttpException(
          { statusCode: 400, message: messages, error: 'Validation failed' },
          400,
        );
      },
    }),
  );

  app.useGlobalInterceptors(new RateLimitInterceptor(new Reflector()));
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalGuards(new JwtAuthGuard(new Reflector()), new RolesGuard(new Reflector()));

  // Serve uploaded product images (no execution - images only)
  app.use(
    '/uploads',
    express.static(join(process.cwd(), 'uploads'), { index: false, extensions: false }),
  );

  await app.listen(config.port, config.host);
  console.log(`JAz Store API listening on ${config.host}:${config.port} (${config.nodeEnv})`);
}

bootstrap();
