import { z } from 'zod';

export const tmdbPageSchema = z.object({
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
});

export const tmdbTrendingSchema = z.object({
  window: z.enum(['day', 'week']).optional().default('week'),
  mediaType: z.enum(['all', 'movie', 'tv']).optional().default('all'),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
});

export const tmdbGenresSchema = z.object({
  mediaType: z.enum(['movie', 'tv', 'series']).optional().default('movie'),
});

export const tmdbSearchSchema = z.object({
  q: z.string().trim().min(1).max(120),
  type: z.enum(['movie', 'series', 'multi']).optional().default('multi'),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
});

export const tmdbIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const tmdbSeasonParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  seasonNumber: z.coerce.number().int().min(0).max(100),
});

export const tmdbEpisodeParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  seasonNumber: z.coerce.number().int().min(0).max(100),
  episodeNumber: z.coerce.number().int().min(1).max(1000),
});

export const tmdbImportSchema = z.object({
  mediaType: z.enum(['movie', 'series']),
  tmdbId: z.coerce.number().int().positive(),
  publish: z.boolean().optional().default(false),
  seasons: z.array(z.coerce.number().int().min(0).max(100)).max(30).optional(),
  includeSpecials: z.boolean().optional().default(false),
});

export type TmdbImportInput = z.infer<typeof tmdbImportSchema>;
