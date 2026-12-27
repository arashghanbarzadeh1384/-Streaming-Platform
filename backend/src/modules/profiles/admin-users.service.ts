import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { paginationMeta } from '../../common/auth-user.js';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: {
    q?: string;
    status?: 'active' | 'suspended';
    role?: 'member' | 'admin';
    page?: number;
    pageSize?: number;
  }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status === 'active' ? 'ACTIVE' : 'SUSPENDED' } : {}),
      ...(query.role
        ? {
            roles: {
              some: {
                role: { name: query.role === 'admin' ? { in: ['ADMIN', 'SUPER_ADMIN', 'CONTENT_MANAGER', 'MODERATOR', 'SUPPORT'] } : 'USER' },
              },
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { email: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          roles: { include: { role: true } },
          profiles: true,
          subscriptions: {
            orderBy: { expiresAt: 'desc' },
            take: 1,
            include: { plan: true },
          },
          _count: { select: { playbackSessions: true, reviews: true } },
        },
      }),
    ]);
    return {
      items: users.map((user) => this.map(user)),
      meta: paginationMeta(page, pageSize, total),
    };
  }

  private map(user: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
    status: string;
    createdAt: Date;
    lastActiveAt: Date | null;
    roles: Array<{ role: { name: string } }>;
    profiles: Array<{
      id: string;
      name: string;
      avatar: string | null;
      isKids: boolean;
      language: string;
      autoplay: boolean;
      quality: string;
      subtitles: boolean;
    }>;
    subscriptions: Array<{
      id: string;
      status: string;
      startedAt: Date;
      expiresAt: Date;
      autoRenew: boolean;
      plan: { id: string; name: string };
    }>;
    _count: { playbackSessions: number; reviews: number };
  }) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar ?? '',
      status: user.status.toLowerCase(),
      role: user.roles.some((item) => item.role.name !== 'USER') ? 'admin' : 'member',
      roles: user.roles.map((item) => item.role.name),
      joinedAt: user.createdAt.toISOString(),
      lastActive: user.lastActiveAt?.toISOString() ?? null,
      profiles: user.profiles.map((profile) => ({
        id: profile.id,
        name: profile.name,
        avatar: profile.avatar ?? '',
        kids: profile.isKids,
        language: profile.language,
        autoplay: profile.autoplay,
        quality: profile.quality,
        subtitles: profile.subtitles,
      })),
      subscription: user.subscriptions[0]
        ? {
            id: user.subscriptions[0].id,
            planId: user.subscriptions[0].plan.id,
            planName: user.subscriptions[0].plan.name,
            status: user.subscriptions[0].status.toLowerCase(),
            startedAt: user.subscriptions[0].startedAt.toISOString(),
            expiresAt: user.subscriptions[0].expiresAt.toISOString(),
            autoRenew: user.subscriptions[0].autoRenew,
          }
        : null,
      watchMinutes: user._count.playbackSessions * 24,
      reviewCount: user._count.reviews,
    };
  }

  async get(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        roles: { include: { role: true } },
        profiles: true,
        subscriptions: { orderBy: { expiresAt: 'desc' }, include: { plan: true } },
        _count: { select: { playbackSessions: true, reviews: true } },
      },
    });
    if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'کاربر پیدا نشد.' });
    return this.map(user);
  }

  async update(id: string, input: { name?: string; email?: string; status?: 'active' | 'suspended'; role?: 'member' | 'admin' }) {
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'کاربر پیدا نشد.' });
    if (input.email && input.email !== user.email) {
      const duplicate = await this.prisma.user.findUnique({ where: { email: input.email } });
      if (duplicate) throw new BadRequestException({ code: 'EMAIL_IN_USE', message: 'این ایمیل قبلاً ثبت شده است.' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.email !== undefined ? { email: input.email.toLowerCase() } : {}),
          ...(input.status !== undefined ? { status: input.status === 'active' ? 'ACTIVE' : 'SUSPENDED' } : {}),
        },
      });
      if (input.role) {
        const role = await tx.role.findUnique({ where: { name: input.role === 'admin' ? 'ADMIN' : 'USER' } });
        if (role) {
          await tx.userRole.deleteMany({ where: { userId: id } });
          await tx.userRole.create({ data: { userId: id, roleId: role.id } });
        }
      }
      if (input.status === 'suspended') {
        await tx.userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
        await tx.refreshTokenFamily.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      }
    });
    return this.get(id);
  }

  async remove(id: string) {
    const result = await this.prisma.user.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), status: 'DELETED' },
    });
    if (!result.count) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'کاربر پیدا نشد.' });
    await this.prisma.$transaction([
      this.prisma.userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
      this.prisma.refreshTokenFamily.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    return { deleted: true };
  }
}
