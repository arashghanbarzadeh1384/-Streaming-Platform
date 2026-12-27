import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { AuditService } from './audit.service.js';

@Controller('admin/audit-logs')
@Can(PermissionPolicy, 'can', () => ['audit_logs.read'])
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('userId') userId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.audit.list({
      q,
      action,
      entityType,
      userId,
      from,
      to,
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }
}
