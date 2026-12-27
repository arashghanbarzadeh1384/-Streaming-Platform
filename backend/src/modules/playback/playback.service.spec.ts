import { ForbiddenException } from '@nestjs/common';
import type { Storage } from '@nestjs/storage';
import type { PrismaService } from '../../database/prisma.service.js';
import type { EngagementService } from '../engagement/engagement.service.js';
import type { EntitlementService } from '../subscriptions/entitlement.service.js';
import { PlaybackService } from './playback.service.js';

function createHarness(options: {
  profile?: Record<string, unknown>;
  title?: Record<string, unknown>;
  subscription?: Record<string, unknown> | Error;
  activeSessions?: number;
}) {
  const prisma = {
    profile: { findFirst: vi.fn().mockResolvedValue(options.profile) },
    title: {
      findFirst: vi.fn().mockResolvedValue(options.title),
      update: vi.fn().mockResolvedValue({}),
    },
    episode: { findUnique: vi.fn().mockResolvedValue(null) },
    playbackSession: {
      count: vi.fn().mockResolvedValue(options.activeSessions ?? 0),
      create: vi.fn().mockResolvedValue({ id: 'session-1' }),
    },
    playbackAccessLog: { create: vi.fn().mockResolvedValue({}) },
  };
  const entitlements = {
    requireSubscription: vi.fn().mockImplementation(async () => {
      if (options.subscription instanceof Error) throw options.subscription;
      return options.subscription;
    }),
  };
  const engagement = { updateProgress: vi.fn() };
  const storage = { disk: vi.fn() };

  const service = new PlaybackService(
    prisma as unknown as PrismaService,
    entitlements as unknown as EntitlementService,
    engagement as unknown as EngagementService,
    storage as unknown as Storage,
  );
  return { service, prisma, entitlements, storage };
}

const baseProfile = { id: 'profile-1', userId: 'user-1', restriction: null };

const baseTitle = {
  id: 'title-1',
  type: 'MOVIE',
  ageRating: '13+',
  availabilities: [],
  subtitles: [],
  audioTracks: [],
  mediaAssets: [],
  series: null,
  trailerUrl: 'https://demo.example/trailer.mp4',
};

const baseSubscription = {
  plan: { id: 'plan-1', quality: '1080p', screens: 2 },
};

describe('PlaybackService authorization', () => {
  it('authorizes playback and returns a demo playback session', async () => {
    const { service, prisma } = createHarness({
      profile: baseProfile,
      title: baseTitle,
      subscription: baseSubscription,
    });

    const result = await service.start('user-1', { profileId: 'profile-1', titleId: 'title-1' }, '127.0.0.1');

    expect(result).toMatchObject({
      sessionId: 'session-1',
      titleId: 'title-1',
      playbackUrl: 'https://demo.example/trailer.mp4',
      isDemoAsset: true,
      drm: null,
      expiresIn: 600,
    });
    expect(prisma.title.update).toHaveBeenCalledWith({
      where: { id: 'title-1' },
      data: { views: { increment: 1 } },
    });
    expect(prisma.playbackAccessLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ allowed: true, reason: 'authorized' }) }),
    );
  });

  it('blocks content above the profile age restriction', async () => {
    const { service, prisma, entitlements } = createHarness({
      profile: { ...baseProfile, restriction: { maxAgeRating: '13+' } },
      title: { ...baseTitle, ageRating: '18+' },
      subscription: baseSubscription,
    });

    await expect(
      service.start('user-1', { profileId: 'profile-1', titleId: 'title-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(entitlements.requireSubscription).not.toHaveBeenCalled();
    expect(prisma.playbackAccessLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ allowed: false, reason: 'age_restriction' }),
      }),
    );
  });

  it('blocks playback without an active subscription', async () => {
    const { service, prisma } = createHarness({
      profile: baseProfile,
      title: baseTitle,
      subscription: new ForbiddenException({ code: 'SUBSCRIPTION_REQUIRED' }),
    });

    await expect(
      service.start('user-1', { profileId: 'profile-1', titleId: 'title-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.playbackSession.create).not.toHaveBeenCalled();
    expect(prisma.playbackAccessLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ allowed: false, reason: 'subscription_required' }),
      }),
    );
  });

  it('enforces the simultaneous stream limit', async () => {
    const { service, prisma } = createHarness({
      profile: baseProfile,
      title: baseTitle,
      subscription: baseSubscription,
      activeSessions: 2,
    });

    await expect(
      service.start('user-1', { profileId: 'profile-1', titleId: 'title-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.playbackSession.create).not.toHaveBeenCalled();
    expect(prisma.playbackAccessLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ allowed: false, reason: 'simultaneous_stream_limit' }),
      }),
    );
  });
});
