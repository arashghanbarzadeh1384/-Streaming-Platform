import { BadRequestException } from '@nestjs/common';
import { extname } from 'node:path';

const allowed: Record<string, { mime: RegExp; extensions: string[]; maxBytes: number }> = {
  POSTER: { mime: /^image\/(jpeg|png|webp|avif)$/, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'], maxBytes: 10 * 1024 * 1024 },
  BACKDROP: { mime: /^image\/(jpeg|png|webp|avif)$/, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'], maxBytes: 15 * 1024 * 1024 },
  EPISODE_THUMBNAIL: { mime: /^image\/(jpeg|png|webp|avif)$/, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'], maxBytes: 10 * 1024 * 1024 },
  PERSON_IMAGE: { mime: /^image\/(jpeg|png|webp|avif)$/, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'], maxBytes: 10 * 1024 * 1024 },
  PROMO: { mime: /^image\/(jpeg|png|webp|avif)$/, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif'], maxBytes: 20 * 1024 * 1024 },
  TRAILER: { mime: /^video\/(mp4|webm|quicktime)$/, extensions: ['.mp4', '.webm', '.mov'], maxBytes: 2 * 1024 * 1024 * 1024 },
  VIDEO: { mime: /^video\/(mp4|webm|quicktime|x-matroska)$/, extensions: ['.mp4', '.webm', '.mov', '.mkv'], maxBytes: 8 * 1024 * 1024 * 1024 },
  SUBTITLE: { mime: /^(text\/vtt|text\/plain|application\/x-subrip)$/, extensions: ['.vtt', '.srt'], maxBytes: 2 * 1024 * 1024 },
  AUDIO: { mime: /^audio\/(mpeg|mp4|aac|ogg|wav)$/, extensions: ['.mp3', '.m4a', '.aac', '.ogg', '.wav'], maxBytes: 1024 * 1024 * 1024 },
};

export function validateUpload(input: { type: string; filename: string; mimeType: string; sizeBytes: number }): void {
  const rule = allowed[input.type];
  if (!rule) throw new BadRequestException({ code: 'UNSUPPORTED_MEDIA_TYPE', message: 'نوع فایل پشتیبانی نمی‌شود.' });
  if (!rule.mime.test(input.mimeType.toLowerCase())) {
    throw new BadRequestException({ code: 'INVALID_MIME_TYPE', message: 'نوع MIME فایل مجاز نیست.' });
  }
  const extension = extname(input.filename).toLowerCase();
  if (!rule.extensions.includes(extension)) {
    throw new BadRequestException({ code: 'INVALID_FILE_EXTENSION', message: 'پسوند فایل مجاز نیست.' });
  }
  if (input.sizeBytes > rule.maxBytes) {
    throw new BadRequestException({ code: 'FILE_TOO_LARGE', message: 'حجم فایل از حد مجاز بیشتر است.' });
  }
  if (input.filename.includes('..') || /[\\/\0]/.test(input.filename)) {
    throw new BadRequestException({ code: 'INVALID_FILENAME', message: 'نام فایل معتبر نیست.' });
  }
}

export function safeObjectName(filename: string): string {
  const extension = extname(filename).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base = filename
    .slice(0, Math.max(0, filename.length - extname(filename).length))
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
  return `${base || 'file'}${extension}`;
}
