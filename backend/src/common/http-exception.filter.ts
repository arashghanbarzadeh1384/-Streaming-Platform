import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedRequest } from './auth-user.js';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<AuthenticatedRequest>();
    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const raw = isHttp ? exception.getResponse() : null;
    const payload = typeof raw === 'string' ? { message: raw } : (raw as Record<string, unknown> | null);

    if (!isHttp) {
      this.logger.error(
        `${request.method} ${request.url} failed`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      success: false,
      requestId: request.requestId,
      timestamp: new Date().toISOString(),
      error: {
        code: payload?.code ?? (status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : 'REQUEST_FAILED'),
        message:
          status >= 500
            ? 'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.'
            : (payload?.message ?? 'درخواست انجام نشد.'),
        ...(payload?.errors ? { details: payload.errors } : {}),
      },
    });
  }
}
