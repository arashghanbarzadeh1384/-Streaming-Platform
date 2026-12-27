import { CallHandler, ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import type { AuthenticatedRequest } from './auth-user.js';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return next.handle().pipe(
      map((data) => {
        if (data instanceof Uint8Array || data instanceof ArrayBuffer) return data;
        return {
          success: true,
          requestId: request.requestId,
          data,
        };
      }),
    );
  }
}
