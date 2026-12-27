import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { paginationMeta } from '../../common/auth-user.js';
import { PrismaService } from '../../database/prisma.service.js';
import { mapTitle, titleInclude } from '../catalog/catalog.mapper.js';

@Injectable()
export class EngagementService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertProfile(userId: string, profileId: string) {
    const profile = await this.prisma.profile.findFirst({ where: { id: profileId, userId } });
    if (!profile) throw new ForbiddenException({ code: 'PROFILE_FORBIDDEN', message: 'این پروفایل متعلق به حساب شما نیست.' });
    return profile;
  }

  async watchlist(userId: string, profileId: string) {
    await this.assertProfile(userId, profileId);
    const watchlist = await this.prisma.watchlist.upsert({
      where: { profileId },
      create: { profileId },
      update: {},
      include: {
        items: {
          orderBy: { addedAt: 'desc' },
          include: { title: { include: titleInclude } },
        },
      },
    });
    return watchlist.items
      .filter((item) => !item.title.deletedAt)
      .map((item) => ({
        id: item.id,
        addedAt: item.addedAt.toISOString(),
        title: mapTitle(item.title),
      }));
  }

  async addToWatchlist(userId: string, profileId: string, titleId: string) {
    await this.assertProfile(userId, profileId);
    const title = await this.prisma.title.findFirst({ where: { id: titleId, deletedAt: null } });
    if (!title) throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان پیدا نشد.' });
    const watchlist = await this.prisma.watchlist.upsert({
      where: { profileId },
      create: { profileId },
      update: {},
    });
    await this.prisma.watchlistItem.upsert({
      where: { watchlistId_titleId: { watchlistId: watchlist.id, titleId } },
      create: { watchlistId: watchlist.id, titleId },
      update: {},
    });
    return { added: true, titleId };
  }

  async removeFromWatchlist(userId: string, profileId: string, titleId: string) {
    await this.assertProfile(userId, profileId);
    const watchlist = await this.prisma.watchlist.findUnique({ where: { profileId } });
    if (watchlist) {
      await this.prisma.watchlistItem.deleteMany({ where: { watchlistId: watchlist.id, titleId } });
    }
    return { removed: true, titleId };
  }

  async toggleWatchlist(userId: string, profileId: string, titleId: string) {
    await this.assertProfile(userId, profileId);
    const watchlist = await this.prisma.watchlist.upsert({
      where: { profileId },
      create: { profileId },
      update: {},
    });
    const existing = await this.prisma.watchlistItem.findUnique({
      where: { watchlistId_titleId: { watchlistId: watchlist.id, titleId } },
    });
    if (existing) {
      await this.prisma.watchlistItem.delete({ where: { id: existing.id } });
      return { added: false, titleId };
    }
    const title = await this.prisma.title.findFirst({ where: { id: titleId, deletedAt: null } });
    if (!title) throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان پیدا نشد.' });
    await this.prisma.watchlistItem.create({ data: { watchlistId: watchlist.id, titleId } });
    return { added: true, titleId };
  }

  async progress(userId: string, profileId: string) {
    await this.assertProfile(userId, profileId);
    const items = await this.prisma.watchProgress.findMany({
      where: { profileId },
      orderBy: { lastWatchedAt: 'desc' },
      include: {
        title: { include: titleInclude },
        episode: true,
      },
    });
    return items
      .filter((item) => !item.title.deletedAt)
      .map((item) => ({
        titleId: item.titleId,
        episodeId: item.episodeId ?? undefined,
        progressSeconds: item.positionSeconds,
        durationSeconds: item.durationSeconds,
        completed: item.completed,
        updatedAt: item.lastWatchedAt.toISOString(),
        title: mapTitle(item.title),
        episode: item.episode
          ? {
              id: item.episode.id,
              number: item.episode.number,
              title: item.episode.title,
              duration: item.episode.duration,
              thumbnail: item.episode.thumbnail,
            }
          : null,
      }));
  }

  async updateProgress(
    userId: string,
    input: {
      profileId: string;
      titleId: string;
      episodeId?: string | null;
      positionSeconds: number;
      durationSeconds: number;
      device?: string;
    },
  ) {
    await this.assertProfile(userId, input.profileId);
    const title = await this.prisma.title.findFirst({ where: { id: input.titleId, deletedAt: null } });
    if (!title) throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان پیدا نشد.' });
    if (input.episodeId) {
      const episode = await this.prisma.episode.findUnique({ where: { id: input.episodeId } });
      if (!episode) throw new NotFoundException({ code: 'EPISODE_NOT_FOUND', message: 'قسمت پیدا نشد.' });
    }
    const position = Math.min(Math.max(0, input.positionSeconds), input.durationSeconds);
    const completed = position >= Math.floor(input.durationSeconds * 0.9);
    const key = `${input.profileId}:${input.titleId}:${input.episodeId ?? 'movie'}`;
    const now = new Date();
    const progress = await this.prisma.watchProgress.upsert({
      where: { progressKey: key },
      create: {
        progressKey: key,
        profileId: input.profileId,
        titleId: input.titleId,
        episodeId: input.episodeId ?? null,
        positionSeconds: position,
        durationSeconds: input.durationSeconds,
        completed,
        lastWatchedAt: now,
      },
      update: {
        positionSeconds: position,
        durationSeconds: input.durationSeconds,
        completed,
        lastWatchedAt: now,
      },
    });
    await this.prisma.watchEvent.create({
      data: {
        profileId: input.profileId,
        titleId: input.titleId,
        episodeId: input.episodeId ?? null,
        eventType: completed ? 'completed' : 'progress',
        positionSeconds: position,
        durationSeconds: input.durationSeconds,
        device: input.device,
      },
    });
    return {
      titleId: progress.titleId,
      episodeId: progress.episodeId ?? undefined,
      progressSeconds: progress.positionSeconds,
      durationSeconds: progress.durationSeconds,
      completed: progress.completed,
      updatedAt: progress.lastWatchedAt.toISOString(),
    };
  }

  async removeProgress(userId: string, profileId: string, titleId: string) {
    await this.assertProfile(userId, profileId);
    await this.prisma.watchProgress.deleteMany({ where: { profileId, titleId } });
    return { removed: true };
  }

  async clearProgress(userId: string, profileId: string) {
    await this.assertProfile(userId, profileId);
    await this.prisma.watchProgress.deleteMany({ where: { profileId } });
    return { cleared: true };
  }

  async setReaction(userId: string, profileId: string, titleId: string, type: 'like' | 'dislike') {
    await this.assertProfile(userId, profileId);
    const existing = await this.prisma.contentReaction.findUnique({
      where: { profileId_titleId: { profileId, titleId } },
    });
    if (existing?.type === type.toUpperCase()) {
      await this.prisma.contentReaction.delete({ where: { id: existing.id } });
      return { reaction: null };
    }
    const reaction = await this.prisma.contentReaction.upsert({
      where: { profileId_titleId: { profileId, titleId } },
      create: { profileId, titleId, type: type === 'like' ? 'LIKE' : 'DISLIKE' },
      update: { type: type === 'like' ? 'LIKE' : 'DISLIKE' },
    });
    return { reaction: reaction.type.toLowerCase() };
  }

  async reactions(userId: string, profileId: string) {
    await this.assertProfile(userId, profileId);
    const reactions = await this.prisma.contentReaction.findMany({ where: { profileId } });
    return Object.fromEntries(reactions.map((reaction) => [reaction.titleId, reaction.type.toLowerCase()]));
  }

  async reviewsForTitle(titleId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { titleId, status: 'APPROVED', deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });
    return reviews.map((review) => ({
      id: review.id,
      titleId: review.titleId,
      userId: review.userId,
      userName: review.user.name,
      userAvatar: review.user.avatar,
      rating: review.rating,
      text: review.text,
      status: review.status.toLowerCase(),
      createdAt: review.createdAt.toISOString(),
    }));
  }

  async createReview(userId: string, input: { titleId: string; profileId?: string; rating: number; text: string }) {
    const title = await this.prisma.title.findFirst({ where: { id: input.titleId, deletedAt: null } });
    if (!title) throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان پیدا نشد.' });
    if (input.profileId) await this.assertProfile(userId, input.profileId);
    const existing = await this.prisma.review.findFirst({
      where: { titleId: input.titleId, userId, deletedAt: null },
    });
    if (existing) {
      return this.prisma.review.update({
        where: { id: existing.id },
        data: { rating: input.rating, text: input.text, status: 'PENDING', profileId: input.profileId ?? existing.profileId },
      });
    }
    return this.prisma.review.create({
      data: {
        titleId: input.titleId,
        userId,
        profileId: input.profileId,
        rating: input.rating,
        text: input.text,
        status: 'PENDING',
      },
    });
  }

  async reportReview(userId: string, reviewId: string, input: { reason: string; details?: string }) {
    const review = await this.prisma.review.findFirst({ where: { id: reviewId, deletedAt: null } });
    if (!review) throw new NotFoundException({ code: 'REVIEW_NOT_FOUND', message: 'نظر پیدا نشد.' });
    return this.prisma.reviewReport.create({
      data: { reviewId, reporterUserId: userId, reason: input.reason, details: input.details },
    });
  }

  async adminReviews(query: {
    q?: string;
    status?: 'pending' | 'approved' | 'rejected' | 'hidden';
    titleId?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      deletedAt: null,
      ...(query.status ? { status: query.status.toUpperCase() as 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN' } : {}),
      ...(query.titleId ? { titleId: query.titleId } : {}),
      ...(query.q
        ? {
            OR: [
              { text: { contains: query.q, mode: 'insensitive' as const } },
              { user: { name: { contains: query.q, mode: 'insensitive' as const } } },
              { title: { title: { contains: query.q, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };
    const [total, reviews] = await this.prisma.$transaction([
      this.prisma.review.count({ where }),
      this.prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true, avatar: true } },
          title: { select: { id: true, title: true, slug: true } },
          _count: { select: { reports: true } },
        },
      }),
    ]);
    return {
      items: reviews.map((review) => ({
        id: review.id,
        titleId: review.titleId,
        titleName: review.title.title,
        titleSlug: review.title.slug,
        userId: review.userId,
        userName: review.user.name,
        userEmail: review.user.email,
        userAvatar: review.user.avatar,
        rating: review.rating,
        text: review.text,
        status: review.status.toLowerCase(),
        reportCount: review._count.reports,
        createdAt: review.createdAt.toISOString(),
      })),
      meta: paginationMeta(page, pageSize, total),
    };
  }

  async moderateReview(moderatorId: string, id: string, status: 'approved' | 'rejected' | 'hidden' | 'pending', note?: string) {
    const review = await this.prisma.review.findFirst({ where: { id, deletedAt: null } });
    if (!review) throw new NotFoundException({ code: 'REVIEW_NOT_FOUND', message: 'نظر پیدا نشد.' });
    const upper = status.toUpperCase() as 'APPROVED' | 'REJECTED' | 'HIDDEN' | 'PENDING';
    await this.prisma.$transaction([
      this.prisma.review.update({ where: { id }, data: { status: upper } }),
      this.prisma.reviewModerationLog.create({
        data: {
          reviewId: id,
          moderatorId,
          fromStatus: review.status,
          toStatus: upper,
          note,
        },
      }),
    ]);
    return { id, status };
  }

  async deleteReview(id: string) {
    const result = await this.prisma.review.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (!result.count) throw new NotFoundException({ code: 'REVIEW_NOT_FOUND', message: 'نظر پیدا نشد.' });
    return { deleted: true };
  }
}
