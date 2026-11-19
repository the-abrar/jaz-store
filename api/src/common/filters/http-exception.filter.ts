import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { config } from '../../config/env';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception instanceof HttpException ? exception.getStatus() : 500;

    const responseBody =
      exception instanceof HttpException
        ? exception.getResponse()
        : exception instanceof Error
          ? exception.message
          : 'Internal server error';

    const message =
      typeof responseBody === 'string'
        ? responseBody
        : ((responseBody as { message?: string })?.message ?? 'Internal server error');

    const error =
      typeof responseBody === 'string' ? undefined : (responseBody as { error?: string })?.error;

    const body: any = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
      ...(error ? { error } : {}),
    };

    // Only include stack trace in non-production
    if (config.nodeEnv !== 'production' && exception instanceof Error) {
      body.stack = exception.stack;
    }

    response.status(status).json(body);
  }
}
