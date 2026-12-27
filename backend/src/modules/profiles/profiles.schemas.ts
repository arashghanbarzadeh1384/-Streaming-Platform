import { z } from 'zod';

export const profileInputSchema = z.object({
  name: z.string().trim().min(1).max(50),
  avatar: z.string().trim().min(1).default('/images/avatars/avatar-1.svg'),
  kids: z.boolean().default(false),
  language: z.enum(['fa', 'en']).default('fa'),
  autoplay: z.boolean().default(true),
  quality: z.enum(['auto', '1080p', '720p']).default('auto'),
  subtitles: z.boolean().default(true),
});

export const profilePatchSchema = profileInputSchema.partial();

export const preferenceSchema = z.object({
  autoplay: z.boolean().optional(),
  preferredQuality: z.enum(['auto', '1080p', '720p', '480p']).optional(),
  subtitlesEnabled: z.boolean().optional(),
  audioLanguage: z.string().max(10).optional(),
  subtitleLanguage: z.string().max(10).optional(),
  autoplayNext: z.boolean().optional(),
  maxAgeRating: z.string().max(20).nullable().optional(),
  blockedGenres: z.array(z.string()).optional(),
  allowDownloads: z.boolean().optional(),
});

export const adminUserUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().optional(),
  status: z.enum(['active', 'suspended']).optional(),
  role: z.enum(['member', 'admin']).optional(),
});
