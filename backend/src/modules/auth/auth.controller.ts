import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../common/auth-user.js';
import { CurrentUser, Public } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { AuthService } from './auth.service.js';
import { REFRESH_COOKIE } from './auth.guard.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.schemas.js';

@Controller('auth')
@Can.Anyone()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  register(
    @Body(new ZodValidationPipe(registerSchema)) body: Parameters<AuthService['register']>[0],
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.auth.register(body, response);
  }

  @Public()
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @Post('login')
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: Parameters<AuthService['login']>[0],
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.auth.login(body, response);
  }

  @Public()
  @Post('refresh')
  refresh(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    return this.auth.refresh(request.cookies?.[REFRESH_COOKIE] as string | undefined, response);
  }

  @Public()
  @Post('logout')
  logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    return this.auth.logout(
      request.user?.sessionId,
      request.cookies?.[REFRESH_COOKIE] as string | undefined,
      response,
    );
  }

  @Post('logout-all')
  logoutAll(@CurrentUser() user: NonNullable<AuthenticatedRequest['user']>, @Res({ passthrough: true }) response: Response) {
    return this.auth.logoutAll(user.id, response);
  }

  @Get('me')
  me(@CurrentUser() user: NonNullable<AuthenticatedRequest['user']>) {
    return this.auth.me(user.id);
  }

  @Get('sessions')
  sessions(@CurrentUser() user: NonNullable<AuthenticatedRequest['user']>) {
    return this.auth.listSessions(user.id);
  }

  @Post('sessions/:id/revoke')
  revokeSession(
    @CurrentUser() user: NonNullable<AuthenticatedRequest['user']>,
    @Param('id') id: string,
  ) {
    return this.auth.revokeSession(user.id, id);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('forgot-password')
  forgotPassword(@Body(new ZodValidationPipe(forgotPasswordSchema)) body: { email: string }) {
    return this.auth.requestPasswordReset(body.email);
  }

  @Public()
  @Post('reset-password')
  resetPassword(@Body(new ZodValidationPipe(resetPasswordSchema)) body: { token: string; password: string }) {
    return this.auth.resetPassword(body.token, body.password);
  }

  @Post('change-password')
  changePassword(
    @CurrentUser() user: NonNullable<AuthenticatedRequest['user']>,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: { currentPassword: string; newPassword: string },
  ) {
    return this.auth.changePassword(user.id, body.currentPassword, body.newPassword, user.sessionId);
  }

  @Public()
  @Post('verify-email')
  verifyEmail(@Body(new ZodValidationPipe(verifyEmailSchema)) body: { token: string }) {
    return this.auth.verifyEmail(body.token);
  }
}
