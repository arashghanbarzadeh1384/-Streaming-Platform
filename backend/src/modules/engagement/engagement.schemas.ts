import { z } from 'zod';

export const watchlistInputSchema = z.object({
  profileId: z.string().min(1),
  titleId: z.string().min(1),
});

export const progressInputSchema = z.object({
  profileId: z.string().min(1),
  titleId: z.string().min(1),
  episodeId: z.string().min(1).nullable().optional(),
  positionSeconds: z.coerce.number().int().min(0),
  durationSeconds: z.coerce.number().int().min(1),
  device: z.string().max(80).optional(),
});

export const reactionInputSchema = z.object({
  profileId: z.string().min(1),
  titleId: z.string().min(1),
  type: z.enum(['like', 'dislike']),
});

export const reviewInputSchema = z.object({
  titleId: z.string().min(1),
  profileId: z.string().min(1).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(3).max(2000),
});

export const reviewReportSchema = z.object({
  reason: z.string().trim().min(2).max(120),
  details: z.string().trim().max(1000).optional(),
});
