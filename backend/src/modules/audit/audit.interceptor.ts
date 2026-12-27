import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { tap, type Observable } from 'rxjs';
import type { AuthenticatedRequest } from '../../common/auth-user.js';
import { AuditService } from './audit.service.js';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const method = request.method;
    const path = request.originalUrl.split('?')[0] ?? request.url;
    const isAdminMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method) && path.includes('/admin/');
    if (!isAdminMutation) return next.handle();

    const segments = path.split('/').filter(Boolean);
    const adminIndex = segments.indexOf('admin');
    const entityType = segments[adminIndex + 1] ?? 'admin';
    const entityId = request.params?.id ?? request.params?.titleId ?? request.params?.seasonId ?? null;

    return next.handle().pipe(
      tap(() => {
        void this.audit
          .record({
            userId: request.user?.id,
            action: `${method} ${path}`,
            entityType,
            entityId: typeof entityId === 'string' ? entityId : null,
            after: { status: 'completed' },
            ipAddress: request.ip,
            userAgent: request.header('user-agent'),
          })
          .catch(() => undefined);
      }),
    );
  }
}
