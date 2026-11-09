import { join } from 'path';
import { HttpException, ValidationPipe } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RateLimitInterceptor } from './common/interceptors/rate-limit.interceptor';
import { config } from './config/env';
import cookieParser from 'cookie-parser';
import express from 'express';

async function bootstrap(): Promise<void> {
  void config;

  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: config.corsOrigin,
      credentials: true,
    },
  });

  app.use(cookieParser());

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

  app.useGlobalInterceptors(new RateLimitInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalGuards(new JwtAuthGuard(new Reflector()), new RolesGuard(new Reflector()));

  // Serve uploaded product images
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  await app.listen(config.port, config.host);
  console.log(`JAz Store API listening on ${config.host}:${config.port} (${config.nodeEnv})`);
}

bootstrap();
