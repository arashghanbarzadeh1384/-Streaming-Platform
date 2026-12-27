import { Module } from '@nestjs/common';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminUsersService } from './admin-users.service.js';
import { ProfilesController } from './profiles.controller.js';
import { ProfilesService } from './profiles.service.js';

@Module({
  controllers: [ProfilesController, AdminUsersController],
  providers: [ProfilesService, AdminUsersService],
  exports: [ProfilesService, AdminUsersService],
})
export class ProfilesModule {}
