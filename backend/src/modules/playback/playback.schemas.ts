import { z } from 'zod';

export const startPlaybackSchema = z.object({
  profileId: z.string().min(1),
  titleId: z.string().min(1).optional(),
  episodeId: z.string().min(1).optional(),
  deviceId: z.string().max(120).optional(),
});

export const playbackProgressSchema = z.object({
  positionSeconds: z.coerce.number().int().min(0),
  durationSeconds: z.coerce.number().int().min(1),
  device: z.string().max(80).optional(),
});
