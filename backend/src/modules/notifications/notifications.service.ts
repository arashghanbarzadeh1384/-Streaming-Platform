import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { paginationMeta } from '../../common/auth-user.js';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailService } from '../../infrastructure/email/email.service.js';

type NotificationInput = {
  title: string;
  description: string;
  audience: 'all' | 'subscribers' | 'new-users' | 'kids';
  status?: 'draft' | 'scheduled' | 'sent';
  scheduledAt?: string;
};

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  async adminList(query: { q?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      ...(query.status ? { status: query.status.toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'SENT' } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' as const } },
              { description: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [total, notifications] = await this.prisma.$transaction([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { deliveries: true } } },
      }),
    ]);
    return {
      items: notifications.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        audience: item.audience.toLowerCase().replace('_', '-'),
        status: item.status.toLowerCase(),
        scheduledAt: item.scheduledAt?.toISOString() ?? '',
        sentAt: item.sentAt?.toISOString() ?? null,
        createdAt: item.createdAt.toISOString(),
        deliveryCount: item._count.deliveries,
      })),
      meta: paginationMeta(page, pageSize, total),
    };
  }

  async create(adminId: string, input: NotificationInput) {
    const notification = await this.prisma.notification.create({
      data: {
        title: input.title,
        description: input.description,
        audience: input.audience.toUpperCase().replace('-', '_') as 'ALL' | 'SUBSCRIBERS' | 'NEW_USERS' | 'KIDS',
        status: input.status?.toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'SENT' | undefined ?? 'DRAFT',
        scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
        createdById: adminId,
      },
    });
    if (input.status === 'sent') await this.send(notification.id);
    return notification;
  }

  async update(id: string, input: Partial<NotificationInput>) {
    const existing = await this.prisma.notification.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'اعلان پیدا نشد.' });
    return this.prisma.notification.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.audience
          ? { audience: input.audience.toUpperCase().replace('-', '_') as 'ALL' | 'SUBSCRIBERS' | 'NEW_USERS' | 'KIDS' }
          : {}),
        ...(input.status ? { status: input.status.toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'SENT' } : {}),
        ...(input.scheduledAt !== undefined
          ? { scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null }
          : {}),
      },
    });
  }

  async remove(id: string) {
    const result = await this.prisma.notification.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'اعلان پیدا نشد.' });
    return { deleted: true };
  }

  async send(id: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification) throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'اعلان پیدا نشد.' });
    if (notification.status === 'SENT') return { sent: true, alreadySent: true };
    const users = await this.audienceUsers(notification.audience);
    await this.prisma.$transaction(async (tx) => {
      for (const user of users) {
        await tx.userNotification.upsert({
          where: {
            notificationId_userId_channel: { notificationId: id, userId: user.id, channel: 'IN_APP' },
          },
          create: { notificationId: id, userId: user.id, channel: 'IN_APP', deliveredAt: new Date() },
          update: { deliveredAt: new Date() },
        });
        await tx.notificationDeliveryLog.create({
          data: { notificationId: id, userId: user.id, channel: 'IN_APP', status: 'SENT', sentAt: new Date() },
        });
      }
      await tx.notification.update({
        where: { id },
        data: { status: 'SENT', sentAt: new Date() },
      });
    });
    for (const user of users) {
      void this.email.send({
        to: user.email,
        subject: notification.title,
        text: notification.description,
      });
    }
    return { sent: true, recipients: users.length };
  }

  private async audienceUsers(audience: 'ALL' | 'SUBSCRIBERS' | 'NEW_USERS' | 'KIDS') {
    const now = new Date();
    switch (audience) {
      case 'SUBSCRIBERS':
        return this.prisma.user.findMany({
          where: {
            status: 'ACTIVE',
            deletedAt: null,
            subscriptions: { some: { status: { in: ['ACTIVE', 'TRIAL'] }, expiresAt: { gt: now } } },
          },
          select: { id: true, email: true },
        });
      case 'NEW_USERS':
        return this.prisma.user.findMany({
          where: { status: 'ACTIVE', deletedAt: null, createdAt: { gte: new Date(now.getTime() - 30 * 86400000) } },
          select: { id: true, email: true },
        });
      case 'KIDS':
        return this.prisma.user.findMany({
          where: { status: 'ACTIVE', deletedAt: null, profiles: { some: { isKids: true } } },
          select: { id: true, email: true },
        });
      default:
        return this.prisma.user.findMany({
          where: { status: 'ACTIVE', deletedAt: null },
          select: { id: true, email: true },
        });
    }
  }

  async myNotifications(userId: string) {
    const items = await this.prisma.userNotification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { notification: true },
      take: 50,
    });
    return items.map((item) => ({
      id: item.id,
      notificationId: item.notificationId,
      title: item.notification.title,
      description: item.notification.description,
      read: Boolean(item.readAt),
      deliveredAt: item.deliveredAt?.toISOString() ?? null,
      createdAt: item.createdAt.toISOString(),
    }));
  }

  async markRead(userId: string, id: string) {
    const item = await this.prisma.userNotification.findFirst({ where: { id, userId } });
    if (!item) throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'اعلان پیدا نشد.' });
    await this.prisma.userNotification.update({ where: { id }, data: { readAt: new Date() } });
    return { read: true };
  }

  async markAllRead(userId: string) {
    await this.prisma.userNotification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { read: true };
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async sendDueScheduled(): Promise<void> {
    const due = await this.prisma.notification.findMany({
      where: { status: 'SCHEDULED', scheduledAt: { lte: new Date() } },
      select: { id: true },
      take: 20,
    });
    for (const notification of due) {
      await this.send(notification.id).catch(() => undefined);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async expireSubscriptions(): Promise<void> {
    const now = new Date();
    const expired = await this.prisma.subscription.findMany({
      where: { status: { in: ['ACTIVE', 'TRIAL'] }, expiresAt: { lte: now } },
      select: { id: true, userId: true },
    });
    for (const subscription of expired) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'EXPIRED',
          autoRenew: false,
          events: { create: { type: 'expired' } },
        },
      });
    }
  }
}
