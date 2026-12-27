import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

type DateQuery = { from?: string; to?: string };

function startOfDay(value: Date): Date {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function monthKey(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;
}

function dayKey(value: Date): string {
  return value.toISOString().slice(0, 10);
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  private range(query: DateQuery = {}) {
    const to = query.to ? new Date(query.to) : new Date();
    const defaultFrom = new Date(to);
    defaultFrom.setDate(defaultFrom.getDate() - 29);
    const from = query.from ? new Date(query.from) : defaultFrom;
    const safeTo = Number.isNaN(to.getTime()) ? new Date() : to;
    const safeFrom = Number.isNaN(from.getTime()) ? new Date(safeTo.getTime() - 29 * 86400000) : from;
    safeFrom.setHours(0, 0, 0, 0);
    safeTo.setHours(23, 59, 59, 999);
    return { from: safeFrom, to: safeTo };
  }

  async overview(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    const activeSince = new Date(Date.now() - 30 * 86400000);
    const [
      totalUsers,
      activeUsers,
      newUsers,
      totalMovies,
      totalSeries,
      totalEpisodes,
      activeSubscriptions,
      watchAggregate,
      playbackSessions,
      revenueAggregate,
      pendingReviews,
      mediaUploads,
    ] = await this.prisma.$transaction([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null, lastActiveAt: { gte: activeSince } } }),
      this.prisma.user.count({ where: { deletedAt: null, createdAt: { gte: from, lte: to } } }),
      this.prisma.title.count({ where: { type: 'MOVIE', deletedAt: null } }),
      this.prisma.title.count({ where: { type: 'SERIES', deletedAt: null } }),
      this.prisma.episode.count(),
      this.prisma.subscription.count({
        where: { status: { in: ['ACTIVE', 'TRIAL'] }, expiresAt: { gt: new Date() } },
      }),
      this.prisma.watchEvent.aggregate({
        where: { occurredAt: { gte: from, lte: to } },
        _sum: { durationSeconds: true },
        _count: { _all: true },
      }),
      this.prisma.playbackSession.count({ where: { startedAt: { gte: from, lte: to } } }),
      this.prisma.paymentTransaction.aggregate({
        where: { status: 'SUCCEEDED', createdAt: { gte: from, lte: to } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.review.count({ where: { status: 'PENDING', deletedAt: null } }),
      this.prisma.mediaUpload.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: { user: { select: { name: true } } },
      }),
    ]);

    const [popularTitles, popularGenres, subscriptionDistribution, recentActivity, recentAudit] =
      await Promise.all([
        this.popularTitles(from, to, 5),
        this.popularGenres(from, to, 6),
        this.prisma.subscription.groupBy({ by: ['status'], _count: { _all: true } }),
        this.prisma.adminActivityLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 8,
          include: { admin: { select: { name: true } } },
        }),
        this.prisma.auditLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 8,
          include: { user: { select: { name: true } } },
        }),
      ]);

    return {
      range: { from: from.toISOString(), to: to.toISOString() },
      stats: {
        totalMovies,
        totalSeries,
        totalEpisodes,
        totalUsers,
        activeUsers,
        newUsers,
        activeSubscriptions,
        totalWatchHours: Math.round((watchAggregate._sum.durationSeconds ?? 0) / 3600),
        playbackSessions,
        revenue: revenueAggregate._sum.amount ?? 0,
        successfulPayments: revenueAggregate._count._all,
        pendingReviews,
      },
      popularTitles,
      popularGenres,
      subscriptionDistribution: subscriptionDistribution.map((item) => ({
        status: item.status.toLowerCase(),
        count: item._count._all,
      })),
      recentActivity: [
        ...recentAudit.map((item) => ({
          id: item.id,
          type: item.action,
          text: `${item.user?.name ?? 'سیستم'} — ${item.action}`,
          time: item.createdAt.toISOString(),
        })),
        ...recentActivity.map((item) => ({
          id: item.id,
          type: item.action,
          text: `${item.admin.name} — ${item.action}`,
          time: item.createdAt.toISOString(),
        })),
      ]
        .sort((a, b) => b.time.localeCompare(a.time))
        .slice(0, 8),
      recentUploads: mediaUploads.map((upload) => ({
        id: upload.id,
        fileName: upload.originalName,
        type: upload.type.toLowerCase(),
        status: upload.status.toLowerCase(),
        sizeBytes: upload.sizeBytes,
        ownerName: upload.user.name,
        createdAt: upload.createdAt.toISOString(),
      })),
    };
  }

  async userGrowth(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    const start = new Date(from);
    start.setMonth(start.getMonth() - 9);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const [users, events] = await Promise.all([
      this.prisma.user.findMany({
        where: { deletedAt: null, createdAt: { gte: start, lte: to } },
        select: { createdAt: true },
      }),
      this.prisma.watchEvent.findMany({
        where: { occurredAt: { gte: start, lte: to } },
        select: { occurredAt: true, durationSeconds: true },
      }),
    ]);
    const buckets = new Map<string, { month: string; users: number; watchHours: number }>();
    const cursor = new Date(start);
    while (cursor <= to) {
      const key = monthKey(cursor);
      buckets.set(key, { month: key, users: 0, watchHours: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    for (const user of users) {
      const bucket = buckets.get(monthKey(user.createdAt));
      if (bucket) bucket.users += 1;
    }
    for (const event of events) {
      const bucket = buckets.get(monthKey(event.occurredAt));
      if (bucket) bucket.watchHours += event.durationSeconds / 3600;
    }
    return [...buckets.values()].map((item) => ({
      ...item,
      watchHours: Math.round(item.watchHours),
    }));
  }

  async watchTime(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    const events = await this.prisma.watchEvent.findMany({
      where: { occurredAt: { gte: from, lte: to } },
      select: { occurredAt: true, durationSeconds: true, device: true },
      orderBy: { occurredAt: 'asc' },
    });
    const buckets = new Map<string, { day: string; hours: number; mobile: number; tv: number }>();
    const cursor = startOfDay(from);
    while (cursor <= to) {
      buckets.set(dayKey(cursor), { day: dayKey(cursor), hours: 0, mobile: 0, tv: 0 });
      cursor.setDate(cursor.getDate() + 1);
    }
    for (const event of events) {
      const bucket = buckets.get(dayKey(event.occurredAt));
      if (!bucket) continue;
      const hours = event.durationSeconds / 3600;
      bucket.hours += hours;
      if ((event.device ?? '').toLowerCase().includes('tv')) bucket.tv += hours;
      else bucket.mobile += hours;
    }
    return [...buckets.values()].map((item) => ({
      ...item,
      hours: Math.round(item.hours * 10) / 10,
      mobile: Math.round(item.mobile * 10) / 10,
      tv: Math.round(item.tv * 10) / 10,
    }));
  }

  async contentPerformance(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    const [titles, episodes] = await Promise.all([
      this.popularTitles(from, to, 10),
      this.prisma.watchEvent.groupBy({
        by: ['episodeId'],
        where: { occurredAt: { gte: from, lte: to }, episodeId: { not: null } },
        _sum: { durationSeconds: true },
        _count: { _all: true },
        orderBy: { _sum: { durationSeconds: 'desc' } },
        take: 10,
      }),
    ]);
    const episodeIds = episodes.map((item) => item.episodeId).filter((id): id is string => Boolean(id));
    const episodeRows = episodeIds.length
      ? await this.prisma.episode.findMany({
          where: { id: { in: episodeIds } },
          include: { season: { include: { series: { include: { title: true } } } } },
        })
      : [];
    const episodeMap = new Map(episodeRows.map((episode) => [episode.id, episode]));
    return {
      titles,
      episodes: episodes
        .map((item) => {
          const episode = item.episodeId ? episodeMap.get(item.episodeId) : undefined;
          if (!episode) return null;
          return {
            id: episode.id,
            title: episode.title,
            seriesTitle: episode.season.series.title.title,
            seasonNumber: episode.season.number,
            episodeNumber: episode.number,
            watchHours: Math.round((item._sum.durationSeconds ?? 0) / 360) / 10,
            plays: item._count._all,
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    };
  }

  async genres(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    return this.popularGenres(from, to, 20);
  }

  async subscriptions(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    const [distribution, renewals, plans] = await Promise.all([
      this.prisma.subscription.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.subscription.count({ where: { startedAt: { gte: from, lte: to } } }),
      this.prisma.subscriptionPlan.findMany({
        include: { _count: { select: { subscriptions: true, paymentTransactions: true } } },
        orderBy: { price: 'asc' },
      }),
    ]);
    return {
      distribution: distribution.map((item) => ({
        status: item.status.toLowerCase(),
        count: item._count._all,
      })),
      newSubscriptions: renewals,
      plans: plans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        price: plan.price,
        currency: plan.currency,
        active: plan.active,
        subscribers: plan._count.subscriptions,
        transactions: plan._count.paymentTransactions,
      })),
    };
  }

  async revenue(query: DateQuery = {}) {
    const { from, to } = this.range(query);
    const transactions = await this.prisma.paymentTransaction.findMany({
      where: { createdAt: { gte: from, lte: to } },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true, amount: true, status: true, currency: true },
    });
    const byDay = new Map<string, { day: string; revenue: number; successful: number; failed: number }>();
    for (const transaction of transactions) {
      const key = dayKey(transaction.createdAt);
      const bucket = byDay.get(key) ?? { day: key, revenue: 0, successful: 0, failed: 0 };
      if (transaction.status === 'SUCCEEDED') {
        bucket.revenue += transaction.amount;
        bucket.successful += 1;
      } else if (transaction.status === 'FAILED') {
        bucket.failed += 1;
      }
      byDay.set(key, bucket);
    }
    return {
      currency: transactions[0]?.currency ?? 'IRR',
      totalRevenue: transactions
        .filter((item) => item.status === 'SUCCEEDED')
        .reduce((sum, item) => sum + item.amount, 0),
      daily: [...byDay.values()],
    };
  }

  private async popularTitles(from: Date, to: Date, take: number) {
    const rows = await this.prisma.watchEvent.groupBy({
      by: ['titleId'],
      where: { occurredAt: { gte: from, lte: to } },
      _sum: { durationSeconds: true },
      _count: { _all: true },
      orderBy: { _sum: { durationSeconds: 'desc' } },
      take,
    });
    const ids = rows.map((row) => row.titleId);
    const titles = ids.length
      ? await this.prisma.title.findMany({
          where: { id: { in: ids } },
          select: {
            id: true,
            title: true,
            type: true,
            poster: true,
            rating: true,
            views: true,
            watchHours: true,
          },
        })
      : [];
    const map = new Map(titles.map((title) => [title.id, title]));
    return rows
      .map((row) => {
        const title = map.get(row.titleId);
        if (!title) return null;
        return {
          id: title.id,
          title: title.title,
          type: title.type.toLowerCase(),
          poster: title.poster,
          rating: title.rating,
          views: title.views,
          watchHours: Math.round((row._sum.durationSeconds ?? 0) / 360) / 10,
          plays: row._count._all,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }

  private async popularGenres(from: Date, to: Date, take: number) {
    const events = await this.prisma.watchEvent.findMany({
      where: { occurredAt: { gte: from, lte: to } },
      select: { titleId: true, durationSeconds: true },
    });
    const titleTotals = new Map<string, number>();
    for (const event of events) {
      titleTotals.set(event.titleId, (titleTotals.get(event.titleId) ?? 0) + event.durationSeconds);
    }
    const titleIds = [...titleTotals.keys()];
    if (!titleIds.length) return [];
    const links = await this.prisma.titleGenre.findMany({
      where: { titleId: { in: titleIds } },
      include: { genre: true },
    });
    const genreTotals = new Map<string, { id: string; name: string; color: string; seconds: number; titles: Set<string> }>();
    for (const link of links) {
      const entry = genreTotals.get(link.genreId) ?? {
        id: link.genreId,
        name: link.genre.name,
        color: link.genre.color,
        seconds: 0,
        titles: new Set<string>(),
      };
      entry.seconds += titleTotals.get(link.titleId) ?? 0;
      entry.titles.add(link.titleId);
      genreTotals.set(link.genreId, entry);
    }
    return [...genreTotals.values()]
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, take)
      .map((item) => ({
        id: item.id,
        name: item.name,
        color: item.color,
        watchHours: Math.round(item.seconds / 360) / 10,
        titleCount: item.titles.size,
      }));
  }
}
