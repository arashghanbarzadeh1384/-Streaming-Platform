import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser } from '../../common/decorators.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
@Can.Anyone()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.myNotifications(user.id);
  }

  @Post(':id/read')
  read(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notifications.markRead(user.id, id);
  }

  @Post('read-all')
  readAll(@CurrentUser() user: AuthUser) {
    return this.notifications.markAllRead(user.id);
  }
}

@Controller('admin/notifications')
@Can(PermissionPolicy, 'can', () => ['notifications.manage'])
export class AdminNotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.notifications.adminList({
      q,
      status,
      page: Math.max(1, Number(page) || 1),
      pageSize: Math.min(100, Math.max(1, Number(pageSize) || 20)),
    });
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: Parameters<NotificationsService['create']>[1]) {
    return this.notifications.create(user.id, body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: Parameters<NotificationsService['update']>[1]) {
    return this.notifications.update(id, body);
  }

  @Post(':id/send')
  send(@Param('id') id: string) {
    return this.notifications.send(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.notifications.remove(id);
  }
}
