import { Body, Controller, Delete, Get, Param, Patch, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { AdminUsersService } from './admin-users.service.js';
import { adminUserUpdateSchema } from './profiles.schemas.js';

@Controller('admin/users')
@Can(PermissionPolicy, 'can', () => ['users.read'])
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('status') status?: 'active' | 'suspended',
    @Query('role') role?: 'member' | 'admin',
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.users.list({
      q,
      status,
      role,
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.users.get(id);
  }

  @Patch(':id')
  @Can(PermissionPolicy, 'can', () => ['users.update'])
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(adminUserUpdateSchema)) body: Parameters<AdminUsersService['update']>[1],
  ) {
    return this.users.update(id, body);
  }

  @Delete(':id')
  @Can(PermissionPolicy, 'can', () => ['users.delete'])
  remove(@Param('id') id: string) {
    return this.users.remove(id);
  }
}
