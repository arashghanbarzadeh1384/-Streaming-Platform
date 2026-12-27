import { z } from 'zod';

export const mediaTypes = [
  'POSTER',
  'BACKDROP',
  'EPISODE_THUMBNAIL',
  'PERSON_IMAGE',
  'TRAILER',
  'VIDEO',
  'SUBTITLE',
  'AUDIO',
  'PROMO',
] as const;

export const requestUploadSchema = z.object({
  type: z.enum(mediaTypes),
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(120),
  sizeBytes: z.coerce.number().int().min(1).max(8 * 1024 * 1024 * 1024),
  titleId: z.string().min(1).optional(),
  episodeId: z.string().min(1).optional(),
});

export const completeUploadSchema = z.object({
  uploadId: z.string().min(1),
});
