import { z } from 'zod';

export const listTitlesSchema = z.object({
  q: z.string().trim().max(120).optional(),
  type: z.enum(['movie', 'series', 'all']).optional(),
  genre: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  minRating: z.coerce.number().min(0).max(10).optional(),
  maxRating: z.coerce.number().min(0).max(10).optional(),
  sort: z.enum(['popular', 'rating', 'newest', 'title', 'trending']).optional().default('popular'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(60).optional().default(24),
  status: z.enum(['draft', 'scheduled', 'published', 'archived']).optional(),
  featured: z.coerce.boolean().optional(),
});

export const searchSchema = z.object({
  q: z.string().trim().min(1).max(120),
  type: z.enum(['movie', 'series', 'all']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(40).optional().default(20),
});

export const titleInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  originalTitle: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(180).optional(),
  type: z.enum(['movie', 'series']).default('movie'),
  description: z.string().trim().min(10).max(5000),
  shortDescription: z.string().trim().min(3).max(500),
  poster: z.string().trim().min(1),
  backdrop: z.string().trim().min(1),
  trailerUrl: z.string().trim().optional().default(''),
  releaseDate: z.string().optional(),
  releaseYear: z.coerce.number().int().min(1900).max(2100),
  runtime: z.coerce.number().int().min(1).max(1000),
  ageRating: z.string().trim().min(1).max(20).default('+12'),
  rating: z.coerce.number().min(0).max(10).default(0),
  genres: z.array(z.string()).default([]),
  categories: z.array(z.string()).default([]),
  cast: z.array(z.string()).default([]),
  director: z.string().trim().optional().default(''),
  creators: z.array(z.string()).default([]),
  productionCompany: z.string().trim().optional().default(''),
  country: z.string().trim().optional().default('ایران'),
  languages: z.array(z.string()).default(['فارسی']),
  subtitles: z.array(z.string()).default(['فارسی']),
  quality: z.string().trim().default('1080p'),
  status: z.enum(['draft', 'scheduled', 'published', 'archived']).default('draft'),
  featured: z.boolean().default(false),
  exclusive: z.boolean().default(false),
  trendingScore: z.coerce.number().default(0),
  popularity: z.coerce.number().default(0),
  views: z.coerce.number().int().min(0).default(0),
  watchHours: z.coerce.number().int().min(0).default(0),
  seoTitle: z.string().trim().optional().default(''),
  seoDescription: z.string().trim().optional().default(''),
  scheduledAt: z.string().optional(),
});

export const titlePatchSchema = titleInputSchema.partial();

export const seasonInputSchema = z.object({
  number: z.coerce.number().int().min(1).max(100),
  title: z.string().trim().min(1).max(120),
  year: z.coerce.number().int().min(1900).max(2100),
});

export const episodeInputSchema = z.object({
  number: z.coerce.number().int().min(1).max(500),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(3).max(3000),
  duration: z.coerce.number().int().min(1).max(600),
  thumbnail: z.string().trim().min(1),
  releaseDate: z.string().optional(),
  sourceUrl: z.string().trim().optional(),
});

export const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export const genreInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().min(1).max(1000),
  artwork: z.string().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#ff6b57'),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().min(1).max(1000),
  image: z.string().optional(),
  order: z.coerce.number().int().default(0),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
});

export const collectionInputSchema = z.object({
  title: z.string().trim().min(1).max(140),
  slug: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().min(1).max(1500),
  image: z.string().optional(),
  order: z.coerce.number().int().default(0),
  visible: z.boolean().default(true),
  featured: z.boolean().default(false),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  titleIds: z.array(z.string()).optional(),
});

export const personInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  biography: z.string().trim().min(1).max(4000),
  image: z.string().optional(),
  birthYear: z.coerce.number().int().min(1850).max(2100).optional(),
  role: z.enum(['actor', 'director', 'writer', 'producer']).optional(),
  contentIds: z.array(z.string()).optional(),
});
