import { Module } from '@nestjs/common';
import { AuthGuard, CsrfGuard } from './auth.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { PermissionPolicy } from './permission.policy.js';
import { TokenService } from './token.service.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, PasswordService, TokenService, PermissionPolicy, AuthGuard, CsrfGuard],
  exports: [AuthService, PasswordService, TokenService, PermissionPolicy, AuthGuard, CsrfGuard],
})
export class AuthModule {}
