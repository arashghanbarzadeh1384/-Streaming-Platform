import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { parseDurationMs, randomToken, sha256 } from '../../common/utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../../infrastructure/email/email.service.js';
import { ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE } from './auth.guard.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

@Injectable()
export class AuthService {
  private readonly refreshTtlMs: number;
  private readonly refreshAbsoluteTtlMs: number;
  private readonly sessionAbsoluteTtlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly email: EmailService,
  ) {
    this.refreshTtlMs = parseDurationMs(config.get<string>('REFRESH_TOKEN_TTL') ?? '30d');
    this.refreshAbsoluteTtlMs = parseDurationMs(config.get<string>('REFRESH_TOKEN_ABSOLUTE_TTL') ?? '90d');
    this.sessionAbsoluteTtlMs = parseDurationMs(config.get<string>('SESSION_ABSOLUTE_TTL') ?? '7d');
  }

  async register(input: RegisterInput, response: Response) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new BadRequestException({ code: 'EMAIL_IN_USE', message: 'این ایمیل قبلاً ثبت شده است.' });
    }
    const passwordHash = await this.passwords.hash(input.password);
    const userRole = await this.prisma.role.findUnique({ where: { name: 'USER' } });
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        credential: { create: { passwordHash, algorithm: 'argon2id' } },
        profiles: {
          create: {
            name: input.name.split(' ')[0] || 'پروفایل من',
            avatar: '/images/avatars/avatar-1.svg',
            preference: { create: {} },
            restriction: { create: {} },
            watchlist: { create: {} },
          },
        },
        roles: userRole ? { create: { roleId: userRole.id } } : undefined,
      },
      include: { roles: true },
    });

    const verificationToken = randomToken();
    await this.prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(verificationToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const verifyUrl = `${this.config.get<string>('APP_URL')}/verify-email?token=${verificationToken}`;
    void this.email.send({
      to: user.email,
      subject: 'ایمیل خود را در پرده تأیید کنید',
      text: `برای تأیید ایمیل خود این پیوند را باز کنید: ${verifyUrl}`,
    });

    const session = await this.createSession(user.id, user.roles.map((item) => item.roleId), response);
    return {
      ...session.user,
      verification: {
        sent: true,
        ...(this.config.get('NODE_ENV') !== 'production' ? { devToken: verificationToken } : {}),
      },
    };
  }

  async login(input: LoginInput, response: Response) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        credential: true,
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    });
    const valid = await this.passwords.verify(user?.credential?.passwordHash, input.password);
    if (!valid || !user || user.status !== 'ACTIVE' || user.deletedAt) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'ایمیل یا رمز عبور نادرست است.',
      });
    }
    const session = await this.createSession(
      user.id,
      user.roles.map((item) => item.role.name),
      response,
      input.rememberMe,
    );
    await this.prisma.user.update({ where: { id: user.id }, data: { lastActiveAt: new Date() } });
    return session.user;
  }

  private async createSession(
    userId: string,
    rolesOrIds: string[],
    response: Response,
    rememberMe = false,
  ) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
        profiles: { orderBy: { createdAt: 'asc' } },
        subscriptions: {
          where: { status: { in: ['ACTIVE', 'TRIAL'] }, expiresAt: { gt: new Date() } },
          include: { plan: true },
          orderBy: { expiresAt: 'desc' },
          take: 1,
        },
      },
    });
    const roles = user.roles.map((item) => item.role.name);
    const permissions = [
      ...new Set(
        user.roles.flatMap((item) =>
          item.role.permissions.map((rolePermission) => rolePermission.permission.key),
        ),
      ),
    ];
    const now = new Date();
    const sessionId = randomUUID();
    const refreshToken = randomToken(48);
    const csrfToken = randomToken(24);
    const familyId = randomUUID();
    const sessionExpiresAt = new Date(now.getTime() + this.sessionAbsoluteTtlMs);
    const refreshExpiresAt = new Date(now.getTime() + this.refreshTtlMs);
    const familyExpiresAt = new Date(now.getTime() + this.refreshAbsoluteTtlMs);
    const access = this.tokens.signAccessToken({ userId, sessionId, roles, permissions });

    await this.prisma.$transaction([
      this.prisma.userSession.create({
        data: { id: sessionId, userId, expiresAt: sessionExpiresAt, lastActiveAt: now },
      }),
      this.prisma.refreshTokenFamily.create({
        data: { id: familyId, userId, expiresAt: familyExpiresAt },
      }),
      this.prisma.refreshToken.create({
        data: {
          id: sha256(refreshToken),
          familyId,
          userId,
          expiresAt: refreshExpiresAt,
          familyExpiresAt,
          claims: { sid: sessionId },
        },
      }),
    ]);
    this.setCookies(response, access.token, refreshToken, csrfToken, rememberMe);
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        roles,
        permissions,
        profiles: user.profiles.map((profile) => ({
          id: profile.id,
          name: profile.name,
          avatar: profile.avatar,
          kids: profile.isKids,
          language: profile.language,
          autoplay: profile.autoplay,
          quality: profile.quality,
          subtitles: profile.subtitles,
        })),
        subscription: user.subscriptions[0] ?? null,
      },
    };
  }

  private setCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
    csrfToken: string,
    rememberMe = false,
  ): void {
    const secure = this.config.get('NODE_ENV') === 'production';
    const base = { secure, sameSite: 'lax' as const, path: '/' };
    response.cookie(ACCESS_COOKIE, accessToken, {
      ...base,
      httpOnly: true,
      maxAge: this.tokens.getAccessTtlMs(),
    });
    response.cookie(REFRESH_COOKIE, refreshToken, {
      ...base,
      httpOnly: true,
      maxAge: rememberMe ? this.refreshAbsoluteTtlMs : this.refreshTtlMs,
    });
    response.cookie(CSRF_COOKIE, csrfToken, {
      ...base,
      httpOnly: false,
      maxAge: this.refreshAbsoluteTtlMs,
    });
  }

  private clearCookies(response: Response): void {
    response.clearCookie(ACCESS_COOKIE, { path: '/' });
    response.clearCookie(REFRESH_COOKIE, { path: '/' });
    response.clearCookie(CSRF_COOKIE, { path: '/' });
  }

  async refresh(refreshToken: string | undefined, response: Response) {
    if (!refreshToken) {
      throw new UnauthorizedException({ code: 'REFRESH_REQUIRED', message: 'نشست قابل تمدید نیست.' });
    }
    const id = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { id },
      include: { family: true },
    });
    if (!stored) {
      throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'نشست معتبر نیست.' });
    }
    if (stored.usedAt) {
      await this.prisma.refreshTokenFamily.update({
        where: { id: stored.familyId },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({ code: 'REFRESH_REUSED', message: 'نشست باطل شد. دوباره وارد شوید.' });
    }
    const now = new Date();
    if (
      stored.family.revokedAt ||
      stored.expiresAt <= now ||
      stored.familyExpiresAt <= now ||
      stored.family.expiresAt <= now
    ) {
      throw new UnauthorizedException({ code: 'REFRESH_EXPIRED', message: 'نشست منقضی شده است.' });
    }
    const claims = (stored.claims ?? {}) as { sid?: string };
    if (!claims.sid) {
      throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'نشست معتبر نیست.' });
    }
    const session = await this.prisma.userSession.findUnique({
      where: { id: claims.sid },
      include: {
        user: {
          include: {
            roles: {
              include: { role: { include: { permissions: { include: { permission: true } } } } },
            },
          },
        },
      },
    });
    if (!session || session.revokedAt || session.expiresAt <= now || session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'SESSION_EXPIRED', message: 'نشست منقضی شده است.' });
    }
    const consumed = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) {
      await this.prisma.refreshTokenFamily.update({
        where: { id: stored.familyId },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException({ code: 'REFRESH_REUSED', message: 'نشست باطل شد. دوباره وارد شوید.' });
    }
    const nextRefresh = randomToken(48);
    const nextExpiresAt = new Date(now.getTime() + this.refreshTtlMs);
    await this.prisma.refreshToken.create({
      data: {
        id: sha256(nextRefresh),
        familyId: stored.familyId,
        userId: stored.userId,
        expiresAt: nextExpiresAt,
        familyExpiresAt: stored.familyExpiresAt,
        claims: { sid: claims.sid },
      },
    });
    const roles = session.user.roles.map((item) => item.role.name);
    const permissions = [
      ...new Set(
        session.user.roles.flatMap((item) =>
          item.role.permissions.map((rolePermission) => rolePermission.permission.key),
        ),
      ),
    ];
    const access = this.tokens.signAccessToken({
      userId: session.userId,
      sessionId: session.id,
      roles,
      permissions,
    });
    this.setCookies(response, access.token, nextRefresh, randomToken(24));
    return { refreshed: true, expiresAt: access.expiresAt.toISOString() };
  }

  async logout(sessionId: string | undefined, refreshToken: string | undefined, response: Response) {
    if (sessionId) {
      await this.prisma.userSession.updateMany({
        where: { id: sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    if (refreshToken) {
      const stored = await this.prisma.refreshToken.findUnique({ where: { id: sha256(refreshToken) } });
      if (stored) {
        await this.prisma.refreshTokenFamily.update({
          where: { id: stored.familyId },
          data: { revokedAt: new Date() },
        });
      }
    }
    this.clearCookies(response);
    return { loggedOut: true };
  }

  async logoutAll(userId: string, response: Response) {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.userSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.refreshTokenFamily.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
    this.clearCookies(response);
    return { loggedOut: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        roles: { include: { role: true } },
        profiles: {
          orderBy: { createdAt: 'asc' },
          include: { preference: true, restriction: true },
        },
        subscriptions: {
          orderBy: { expiresAt: 'desc' },
          take: 1,
          include: { plan: { include: { features: { orderBy: { order: 'asc' } } } } },
        },
      },
    });
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      emailVerified: Boolean(user.emailVerifiedAt),
      roles: user.roles.map((item) => item.role.name),
      profiles: user.profiles.map((profile) => ({
        id: profile.id,
        name: profile.name,
        avatar: profile.avatar,
        kids: profile.isKids,
        language: profile.language,
        autoplay: profile.autoplay,
        quality: profile.quality,
        subtitles: profile.subtitles,
        preference: profile.preference,
        restriction: profile.restriction,
      })),
      subscription: user.subscriptions[0] ?? null,
    };
  }

  async listSessions(userId: string) {
    const sessions = await this.prisma.userSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastActiveAt: 'desc' },
    });
    return sessions.map((session) => ({
      id: session.id,
      createdAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
      expiresAt: session.expiresAt,
      metadata: session.metadata,
    }));
  }

  async revokeSession(userId: string, sessionId: string) {
    const result = await this.prisma.userSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count === 0) {
      throw new BadRequestException({ code: 'SESSION_NOT_FOUND', message: 'نشست یافت نشد.' });
    }
    return { revoked: true };
  }

  async requestPasswordReset(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    let devToken: string | undefined;
    if (user && user.status === 'ACTIVE') {
      const token = randomToken();
      devToken = token;
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const url = `${this.config.get<string>('APP_URL')}/reset-password?token=${token}`;
      void this.email.send({
        to: user.email,
        subject: 'بازیابی رمز عبور پرده',
        text: `برای تعیین رمز عبور جدید این پیوند را باز کنید: ${url}`,
      });
    }
    return {
      sent: true,
      message: 'اگر حسابی با این ایمیل وجود داشته باشد، پیوند بازیابی ارسال می‌شود.',
      ...(this.config.get('NODE_ENV') !== 'production' && devToken ? { devToken } : {}),
    };
  }

  async resetPassword(token: string, password: string) {
    const stored = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(token) },
    });
    const now = new Date();
    if (!stored || stored.consumedAt || stored.expiresAt <= now) {
      throw new BadRequestException({ code: 'INVALID_RESET_TOKEN', message: 'پیوند بازیابی معتبر یا منقضی نشده است.' });
    }
    const passwordHash = await this.passwords.hash(password);
    await this.prisma.$transaction([
      this.prisma.userCredential.update({
        where: { userId: stored.userId },
        data: { passwordHash, algorithm: 'argon2id' },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: stored.id },
        data: { consumedAt: now },
      }),
      this.prisma.userSession.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.refreshTokenFamily.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
    return { reset: true };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string, sessionId: string) {
    const credential = await this.prisma.userCredential.findUnique({ where: { userId } });
    const valid = await this.passwords.verify(credential?.passwordHash, currentPassword);
    if (!valid) {
      throw new BadRequestException({ code: 'INVALID_PASSWORD', message: 'رمز عبور فعلی نادرست است.' });
    }
    const passwordHash = await this.passwords.hash(newPassword);
    await this.prisma.$transaction([
      this.prisma.userCredential.update({ where: { userId }, data: { passwordHash } }),
      this.prisma.userSession.updateMany({
        where: { userId, id: { not: sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshTokenFamily.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { changed: true };
  }

  async verifyEmail(token: string) {
    const stored = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: sha256(token) },
    });
    const now = new Date();
    if (!stored || stored.consumedAt || stored.expiresAt <= now) {
      throw new BadRequestException({ code: 'INVALID_VERIFICATION_TOKEN', message: 'پیوند تأیید معتبر نیست.' });
    }
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: stored.userId },
        data: { emailVerifiedAt: now },
      }),
      this.prisma.emailVerificationToken.update({
        where: { id: stored.id },
        data: { consumedAt: now },
      }),
    ]);
    return { verified: true };
  }
}
