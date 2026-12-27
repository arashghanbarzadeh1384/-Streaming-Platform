import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import type { AuthenticatedRequest, AuthUser } from '../../common/auth-user.js';
import { IS_PUBLIC_KEY, OPTIONAL_AUTH_KEY } from '../../common/decorators.js';
import { safeEqual } from '../../common/utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { TokenService } from './token.service.js';

export const ACCESS_COOKIE = 'pardeh_access';
export const REFRESH_COOKIE = 'pardeh_refresh';
export const CSRF_COOKIE = 'pardeh_csrf';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets) ?? false;
    const optional = this.reflector.getAllAndOverride<boolean>(OPTIONAL_AUTH_KEY, targets) ?? false;
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const bearer = request.header('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
    const cookieToken = request.cookies?.[ACCESS_COOKIE] as string | undefined;
    const token = bearer ?? cookieToken;

    if (!token) {
      if (isPublic || optional) return true;
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'برای ادامه باید وارد حساب شوید.' });
    }

    const claims = this.tokens.verifyAccessToken(token);
    if (!claims) {
      if (isPublic || optional) return true;
      throw new UnauthorizedException({ code: 'INVALID_TOKEN', message: 'نشست شما معتبر نیست. دوباره وارد شوید.' });
    }

    const session = await this.prisma.userSession.findUnique({
      where: { id: claims.sid },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: { include: { permissions: { include: { permission: true } } } },
              },
            },
          },
        },
      },
    });

    const now = new Date();
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.user.status !== 'ACTIVE' ||
      session.user.deletedAt
    ) {
      if (isPublic || optional) return true;
      throw new UnauthorizedException({ code: 'SESSION_EXPIRED', message: 'نشست شما منقضی شده است.' });
    }

    const roles = session.user.roles.map((item) => item.role.name);
    const permissions = [
      ...new Set(
        session.user.roles.flatMap((item) =>
          item.role.permissions.map((rolePermission) => rolePermission.permission.key),
        ),
      ),
    ];
    const user: AuthUser = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      roles,
      permissions,
      sessionId: session.id,
    };
    request.user = user;
    void this.prisma.userSession
      .update({ where: { id: session.id }, data: { lastActiveAt: now } })
      .catch(() => undefined);
    void this.prisma.user
      .update({ where: { id: session.userId }, data: { lastActiveAt: now } })
      .catch(() => undefined);
    return true;
  }
}

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;
    if (request.header('authorization')) return true;
    if (!request.cookies?.[ACCESS_COOKIE]) return true;

    const origin = request.header('origin');
    if (origin) {
      const allowed = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
      if (!allowed.includes(origin)) {
        throw new ForbiddenException({ code: 'CSRF_REJECTED', message: 'منبع درخواست مجاز نیست.' });
      }
      response.setHeader('vary', 'Origin');
    }

    const cookieToken = request.cookies?.[CSRF_COOKIE] as string | undefined;
    const headerToken = request.header('x-csrf-token');
    if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
      throw new ForbiddenException({ code: 'CSRF_TOKEN_INVALID', message: 'توکن CSRF معتبر نیست.' });
    }

    return true;
  }
}
