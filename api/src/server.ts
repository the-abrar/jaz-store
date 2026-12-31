import type { NextFunction, Request, Response } from 'express';
import { join } from 'path';
import { HttpException, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import type { ExpressAdapter, NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { config, validateEnv } from './config/env';

let cachedApp: NestExpressApplication | null = null;

export async function bootstrapServer(): Promise<NestExpressApplication> {
  if (cachedApp) return cachedApp;

  validateEnv();

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  (app.getHttpAdapter() as ExpressAdapter).set('trust proxy', 1);

  const allowedOrigins = config.corsOrigins;
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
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

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ limit: '1mb', extended: true }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const e = err as { type?: string };
    if (e?.type === 'entity.too.large') {
      res.status(413).json({
        statusCode: 413,
        timestamp: new Date().toISOString(),
        path: _req.url,
        message: 'Request body too large',
        error: 'Payload Too Large',
      });
      return;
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

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalGuards(new JwtAuthGuard(new Reflector()), new RolesGuard(new Reflector()));

  app.use(
    '/uploads',
    express.static(join(process.cwd(), 'uploads'), { index: false, extensions: false }),
  );

  await app.init();
  cachedApp = app;
  return app;
}
