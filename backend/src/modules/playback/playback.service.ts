import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Storage } from '@nestjs/storage';
import { PrismaService } from '../../database/prisma.service.js';
import { EngagementService } from '../engagement/engagement.service.js';
import { EntitlementService } from '../subscriptions/entitlement.service.js';

function ageNumber(value: string | null | undefined): number {
  const match = /\d+/.exec(value ?? '');
  return match ? Number(match[0]) : 0;
}

@Injectable()
export class PlaybackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementService,
    private readonly engagement: EngagementService,
    private readonly storage: Storage,
  ) {}

  private async logAccess(input: {
    userId: string;
    profileId: string;
    titleId: string;
    episodeId?: string | null;
    allowed: boolean;
    reason: string;
    ipAddress?: string;
  }) {
    await this.prisma.playbackAccessLog.create({
      data: {
        userId: input.userId,
        profileId: input.profileId,
        titleId: input.titleId,
        episodeId: input.episodeId ?? null,
        allowed: input.allowed,
        reason: input.reason,
        ipAddress: input.ipAddress,
      },
    });
  }

  async start(
    userId: string,
    input: { profileId: string; titleId: string; episodeId?: string; deviceId?: string },
    ipAddress?: string,
  ) {
    const profile = await this.prisma.profile.findFirst({
      where: { id: input.profileId, userId },
      include: { restriction: true },
    });
    if (!profile) {
      throw new ForbiddenException({ code: 'PROFILE_FORBIDDEN', message: 'این پروفایل متعلق به حساب شما نیست.' });
    }
    const title = await this.prisma.title.findFirst({
      where: { id: input.titleId, deletedAt: null, status: 'PUBLISHED' },
      include: {
        availabilities: true,
        subtitles: true,
        audioTracks: true,
        mediaAssets: { where: { type: 'VIDEO' }, include: { files: { include: { renditions: true } } } },
        series: { include: { seasons: { include: { episodes: true } } } },
      },
    });
    if (!title) {
      throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان موردنظر پیدا نشد.' });
    }
    let episode: (typeof title.series extends infer _ ? {
      id: string;
      title: string;
      number: number;
      duration: number;
      thumbnail: string;
      sourceUrl: string | null;
      seasonId: string;
    } : never) | null = null;
    if (input.episodeId) {
      const found = await this.prisma.episode.findUnique({
        where: { id: input.episodeId },
        include: { season: { include: { series: true } } },
      });
      if (!found || found.season.series.titleId !== title.id) {
        throw new BadRequestException({ code: 'EPISODE_MISMATCH', message: 'این قسمت متعلق به عنوان انتخاب‌شده نیست.' });
      }
      episode = found;
    } else if (title.type === 'SERIES') {
      const first = title.series?.seasons[0]?.episodes[0];
      if (first) episode = first;
    }

    const now = new Date();
    const activeAvailability = title.availabilities.filter(
      (item) =>
        item.isAvailable &&
        (!item.startsAt || item.startsAt <= now) &&
        (!item.endsAt || item.endsAt >= now),
    );
    if (title.availabilities.length > 0 && activeAvailability.length === 0) {
      await this.logAccess({
        userId,
        profileId: profile.id,
        titleId: title.id,
        episodeId: episode?.id,
        allowed: false,
        reason: 'availability_window',
        ipAddress,
      });
      throw new ForbiddenException({ code: 'CONTENT_UNAVAILABLE', message: 'این محتوا در حال حاضر در دسترس نیست.' });
    }

    const maxAge = ageNumber(profile.restriction?.maxAgeRating);
    if (maxAge > 0 && ageNumber(title.ageRating) > maxAge) {
      await this.logAccess({
        userId,
        profileId: profile.id,
        titleId: title.id,
        episodeId: episode?.id,
        allowed: false,
        reason: 'age_restriction',
        ipAddress,
      });
      throw new ForbiddenException({
        code: 'AGE_RESTRICTED',
        message: 'این محتوا برای محدوده سنی این پروفایل مناسب نیست.',
      });
    }

    let subscription;
    try {
      subscription = await this.entitlements.requireSubscription(userId);
    } catch (error) {
      await this.logAccess({
        userId,
        profileId: profile.id,
        titleId: title.id,
        episodeId: episode?.id,
        allowed: false,
        reason: 'subscription_required',
        ipAddress,
      });
      throw error;
    }

    const activeSessions = await this.prisma.playbackSession.count({
      where: {
        userId,
        status: 'ACTIVE',
        lastHeartbeatAt: { gt: new Date(now.getTime() - 5 * 60 * 1000) },
      },
    });
    if (activeSessions >= subscription.plan.screens) {
      await this.logAccess({
        userId,
        profileId: profile.id,
        titleId: title.id,
        episodeId: episode?.id,
        allowed: false,
        reason: 'simultaneous_stream_limit',
        ipAddress,
      });
      throw new ForbiddenException({
        code: 'STREAM_LIMIT_REACHED',
        message: 'تعداد دستگاه‌های هم‌زمان از سقف طرح اشتراک شما بیشتر است.',
      });
    }

    const session = await this.prisma.playbackSession.create({
      data: {
        userId,
        profileId: profile.id,
        titleId: title.id,
        episodeId: episode?.id ?? null,
        deviceId: input.deviceId,
        ipAddress,
        quality: subscription.plan.quality,
      },
    });
    await this.prisma.title.update({ where: { id: title.id }, data: { views: { increment: 1 } } });
    await this.logAccess({
      userId,
      profileId: profile.id,
      titleId: title.id,
      episodeId: episode?.id,
      allowed: true,
      reason: 'authorized',
      ipAddress,
    });

    const videoAsset = title.mediaAssets[0];
    let playbackUrl = episode?.sourceUrl ?? title.trailerUrl ?? null;
    let isDemoAsset = true;
    let qualities: string[] = ['auto'];
    if (videoAsset) {
      const file = videoAsset.files[0];
      const rendition = file?.renditions[0];
      const key = rendition?.hlsPlaylistKey ?? file?.storageKey;
      if (key) {
        try {
          playbackUrl = await this.storage.disk('private').signedUrl(key, {
            expiresIn: '10m',
            disposition: 'inline',
          });
          isDemoAsset = false;
          // Only advertise renditions that were actually produced for this asset.
          const resolutions = new Set<string>();
          for (const asset of title.mediaAssets) {
            for (const assetFile of asset.files) {
              for (const assetRendition of assetFile.renditions) {
                resolutions.add(assetRendition.resolution);
              }
            }
          }
          qualities = ['auto', ...resolutions];
        } catch {
          playbackUrl = episode?.sourceUrl ?? title.trailerUrl ?? null;
        }
      }
    }
    return {
      sessionId: session.id,
      titleId: title.id,
      episodeId: episode?.id ?? null,
      episode: episode
        ? {
            id: episode.id,
            number: episode.number,
            title: episode.title,
            duration: episode.duration,
            thumbnail: episode.thumbnail,
          }
        : null,
      playbackUrl,
      isDemoAsset,
      drm: null,
      qualities,
      subtitles: title.subtitles.map((track) => ({ language: track.language, label: track.label, default: track.isDefault })),
      audioTracks: title.audioTracks.map((track) => ({ language: track.language, label: track.label, default: track.isDefault })),
      expiresIn: 600,
      plan: { id: subscription.plan.id, quality: subscription.plan.quality, screens: subscription.plan.screens },
    };
  }

  async startEpisode(userId: string, episodeId: string, profileId: string, deviceId?: string, ipAddress?: string) {
    const episode = await this.prisma.episode.findUnique({
      where: { id: episodeId },
      include: { season: { include: { series: true } } },
    });
    if (!episode) throw new NotFoundException({ code: 'EPISODE_NOT_FOUND', message: 'قسمت پیدا نشد.' });
    return this.start(
      userId,
      { profileId, titleId: episode.season.series.titleId, episodeId, deviceId },
      ipAddress,
    );
  }

  async progress(
    userId: string,
    sessionId: string,
    input: { positionSeconds: number; durationSeconds: number; device?: string },
  ) {
    const session = await this.prisma.playbackSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new NotFoundException({ code: 'PLAYBACK_SESSION_NOT_FOUND', message: 'نشست پخش پیدا نشد.' });
    if (session.status !== 'ACTIVE') {
      throw new BadRequestException({ code: 'PLAYBACK_SESSION_ENDED', message: 'نشست پخش پایان یافته است.' });
    }
    await this.prisma.playbackSession.update({
      where: { id: session.id },
      data: { lastHeartbeatAt: new Date() },
    });
    return this.engagement.updateProgress(userId, {
      profileId: session.profileId,
      titleId: session.titleId,
      episodeId: session.episodeId,
      ...input,
    });
  }

  async end(userId: string, sessionId: string) {
    const session = await this.prisma.playbackSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new NotFoundException({ code: 'PLAYBACK_SESSION_NOT_FOUND', message: 'نشست پخش پیدا نشد.' });
    await this.prisma.playbackSession.update({
      where: { id: session.id },
      data: { status: 'ENDED', endedAt: new Date(), lastHeartbeatAt: new Date() },
    });
    return { ended: true };
  }

  async session(userId: string, sessionId: string) {
    const session = await this.prisma.playbackSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        title: { select: { id: true, title: true, slug: true, poster: true } },
        episode: { select: { id: true, number: true, title: true, duration: true } },
      },
    });
    if (!session) throw new NotFoundException({ code: 'PLAYBACK_SESSION_NOT_FOUND', message: 'نشست پخش پیدا نشد.' });
    return session;
  }

  async accessLogs(query: { allowed?: boolean; page?: number; pageSize?: number }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = query.allowed !== undefined ? { allowed: query.allowed } : {};
    const [total, logs] = await this.prisma.$transaction([
      this.prisma.playbackAccessLog.count({ where }),
      this.prisma.playbackAccessLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: { select: { id: true, name: true, email: true } },
          title: { select: { id: true, title: true } },
          episode: { select: { id: true, title: true } },
        },
      }),
    ]);
    return {
      items: logs.map((log) => ({
        id: log.id,
        allowed: log.allowed,
        reason: log.reason,
        userName: log.user.name,
        titleName: log.title.title,
        episodeName: log.episode?.title ?? null,
        createdAt: log.createdAt.toISOString(),
      })),
      meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
    };
  }
}
