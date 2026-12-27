import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Public } from '../../common/decorators.js';
import { PermissionPolicy } from '../auth/permission.policy.js';
import { SettingsService, type SettingsUpdateInput } from './settings.service.js';

@Controller('settings')
@Can.Anyone()
export class PublicSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Public()
  @Get('public')
  getPublic() {
    return this.settings.getPublic();
  }
}

@Controller('admin/settings')
@Can(PermissionPolicy, 'can', () => ['settings.manage'])
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  get() {
    return this.settings.getAll();
  }

  @Put()
  update(@Body() body: SettingsUpdateInput) {
    return this.settings.update(body);
  }

  @Post('reset-demo')
  resetDemo() {
    return this.settings.resetDemoData();
  }
}
