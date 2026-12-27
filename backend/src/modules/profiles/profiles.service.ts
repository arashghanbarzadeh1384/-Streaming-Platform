import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

type ProfileInput = {
  name: string;
  avatar: string;
  kids: boolean;
  language: 'fa' | 'en';
  autoplay: boolean;
  quality: 'auto' | '1080p' | '720p';
  subtitles: boolean;
};

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  private map(profile: {
    id: string;
    name: string;
    avatar: string | null;
    isKids: boolean;
    language: string;
    autoplay: boolean;
    quality: string;
    subtitles: boolean;
    preference?: {
      autoplay: boolean;
      preferredQuality: string;
      subtitlesEnabled: boolean;
      audioLanguage: string;
      subtitleLanguage: string;
      autoplayNext: boolean;
    } | null;
    restriction?: {
      maxAgeRating: string | null;
      blockedGenres: string[];
      allowDownloads: boolean;
    } | null;
  }) {
    return {
      id: profile.id,
      name: profile.name,
      avatar: profile.avatar ?? '',
      kids: profile.isKids,
      language: profile.language,
      autoplay: profile.autoplay,
      quality: profile.quality,
      subtitles: profile.subtitles,
      preference: profile.preference ?? null,
      restriction: profile.restriction ?? null,
    };
  }

  async list(userId: string) {
    const profiles = await this.prisma.profile.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: { preference: true, restriction: true },
    });
    return profiles.map((profile) => this.map(profile));
  }

  async get(userId: string, id: string) {
    const profile = await this.prisma.profile.findFirst({
      where: { id, userId },
      include: { preference: true, restriction: true },
    });
    if (!profile) throw new NotFoundException({ code: 'PROFILE_NOT_FOUND', message: 'پروفایل پیدا نشد.' });
    return this.map(profile);
  }

  async create(userId: string, input: ProfileInput) {
    const count = await this.prisma.profile.count({ where: { userId } });
    if (count >= 5) {
      throw new BadRequestException({ code: 'PROFILE_LIMIT', message: 'حداکثر پنج پروفایل برای هر حساب مجاز است.' });
    }
    const profile = await this.prisma.profile.create({
      data: {
        userId,
        name: input.name,
        avatar: input.avatar,
        isKids: input.kids,
        language: input.language,
        autoplay: input.autoplay,
        quality: input.quality,
        subtitles: input.subtitles,
        preference: {
          create: {
            autoplay: input.autoplay,
            preferredQuality: input.quality,
            subtitlesEnabled: input.subtitles,
          },
        },
        restriction: { create: { maxAgeRating: input.kids ? '+7' : null } },
        watchlist: { create: {} },
      },
      include: { preference: true, restriction: true },
    });
    return this.map(profile);
  }

  async update(userId: string, id: string, input: Partial<ProfileInput>) {
    const existing = await this.prisma.profile.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException({ code: 'PROFILE_NOT_FOUND', message: 'پروفایل پیدا نشد.' });
    const profile = await this.prisma.profile.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.avatar !== undefined ? { avatar: input.avatar } : {}),
        ...(input.kids !== undefined ? { isKids: input.kids } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.autoplay !== undefined ? { autoplay: input.autoplay } : {}),
        ...(input.quality !== undefined ? { quality: input.quality } : {}),
        ...(input.subtitles !== undefined ? { subtitles: input.subtitles } : {}),
      },
      include: { preference: true, restriction: true },
    });
    return this.map(profile);
  }

  async remove(userId: string, id: string) {
    const count = await this.prisma.profile.count({ where: { userId } });
    if (count <= 1) {
      throw new BadRequestException({ code: 'LAST_PROFILE', message: 'آخرین پروفایل قابل حذف نیست.' });
    }
    const result = await this.prisma.profile.deleteMany({ where: { id, userId } });
    if (!result.count) throw new NotFoundException({ code: 'PROFILE_NOT_FOUND', message: 'پروفایل پیدا نشد.' });
    return { deleted: true };
  }

  async updatePreferences(
    userId: string,
    id: string,
    input: {
      autoplay?: boolean;
      preferredQuality?: 'auto' | '1080p' | '720p' | '480p';
      subtitlesEnabled?: boolean;
      audioLanguage?: string;
      subtitleLanguage?: string;
      autoplayNext?: boolean;
      maxAgeRating?: string | null;
      blockedGenres?: string[];
      allowDownloads?: boolean;
    },
  ) {
    const profile = await this.prisma.profile.findFirst({ where: { id, userId } });
    if (!profile) throw new NotFoundException({ code: 'PROFILE_NOT_FOUND', message: 'پروفایل پیدا نشد.' });
    const preferenceData = {
      ...(input.autoplay !== undefined ? { autoplay: input.autoplay } : {}),
      ...(input.preferredQuality !== undefined ? { preferredQuality: input.preferredQuality } : {}),
      ...(input.subtitlesEnabled !== undefined ? { subtitlesEnabled: input.subtitlesEnabled } : {}),
      ...(input.audioLanguage !== undefined ? { audioLanguage: input.audioLanguage } : {}),
      ...(input.subtitleLanguage !== undefined ? { subtitleLanguage: input.subtitleLanguage } : {}),
      ...(input.autoplayNext !== undefined ? { autoplayNext: input.autoplayNext } : {}),
    };
    const restrictionData = {
      ...(input.maxAgeRating !== undefined ? { maxAgeRating: input.maxAgeRating } : {}),
      ...(input.blockedGenres !== undefined ? { blockedGenres: input.blockedGenres } : {}),
      ...(input.allowDownloads !== undefined ? { allowDownloads: input.allowDownloads } : {}),
    };
    await this.prisma.$transaction([
      this.prisma.profilePreference.upsert({
        where: { profileId: id },
        create: { profileId: id, ...preferenceData },
        update: preferenceData,
      }),
      this.prisma.profileRestriction.upsert({
        where: { profileId: id },
        create: { profileId: id, ...restrictionData },
        update: restrictionData,
      }),
      this.prisma.profile.update({
        where: { id },
        data: {
          ...(input.autoplay !== undefined ? { autoplay: input.autoplay } : {}),
          ...(input.preferredQuality !== undefined ? { quality: input.preferredQuality } : {}),
          ...(input.subtitlesEnabled !== undefined ? { subtitles: input.subtitlesEnabled } : {}),
        },
      }),
    ]);
    return this.get(userId, id);
  }

  async history(userId: string, profileId: string) {
    await this.get(userId, profileId);
    const progress = await this.prisma.watchProgress.findMany({
      where: { profileId },
      orderBy: { lastWatchedAt: 'desc' },
      include: { title: { select: { id: true, slug: true, title: true, poster: true, type: true } }, episode: true },
    });
    return progress.map((item) => ({
      titleId: item.titleId,
      episodeId: item.episodeId ?? undefined,
      progressSeconds: item.positionSeconds,
      durationSeconds: item.durationSeconds,
      completed: item.completed,
      updatedAt: item.lastWatchedAt.toISOString(),
      title: item.title,
      episode: item.episode
        ? { id: item.episode.id, number: item.episode.number, title: item.episode.title }
        : null,
    }));
  }
}
