import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Storage } from '@nestjs/storage';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { QueueService } from './queue.service.js';
import { safeObjectName, validateUpload } from './media-validation.js';

const PUBLIC_TYPES = new Set(['POSTER', 'BACKDROP', 'EPISODE_THUMBNAIL', 'PERSON_IMAGE', 'PROMO']);

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: Storage,
    private readonly queue: QueueService,
    private readonly config: ConfigService,
  ) {}

  async requestUpload(
    userId: string,
    input: {
      type: 'POSTER' | 'BACKDROP' | 'EPISODE_THUMBNAIL' | 'PERSON_IMAGE' | 'TRAILER' | 'VIDEO' | 'SUBTITLE' | 'AUDIO' | 'PROMO';
      filename: string;
      mimeType: string;
      sizeBytes: number;
      titleId?: string;
      episodeId?: string;
    },
  ) {
    validateUpload(input);
    if (input.titleId) {
      const title = await this.prisma.title.findFirst({ where: { id: input.titleId, deletedAt: null } });
      if (!title) throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان پیدا نشد.' });
    }
    if (input.episodeId) {
      const episode = await this.prisma.episode.findUnique({ where: { id: input.episodeId } });
      if (!episode) throw new NotFoundException({ code: 'EPISODE_NOT_FOUND', message: 'قسمت پیدا نشد.' });
    }
    const isPublic = PUBLIC_TYPES.has(input.type);
    const diskName = isPublic ? 'public' : 'private';
    const disk = this.storage.disk(diskName);
    const key = `${input.type.toLowerCase()}/${userId}/${randomUUID()}-${safeObjectName(input.filename)}`;
    const signed = await disk.signedUpload(key, {
      contentType: input.mimeType,
      contentLength: input.sizeBytes,
      expiresIn: '15m',
    });
    const upload = await this.prisma.mediaUpload.create({
      data: {
        userId,
        titleId: input.titleId,
        episodeId: input.episodeId,
        type: input.type,
        originalName: input.filename,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        storageKey: key,
        uploadUrl: signed.url,
        expiresAt: signed.expiresAt,
        status: 'QUEUED',
      },
    });
    return {
      uploadId: upload.id,
      bucket: isPublic ? this.config.get('S3_PUBLIC_BUCKET') : this.config.get('S3_PRIVATE_BUCKET'),
      storageKey: key,
      uploadUrl: signed.url,
      method: signed.method,
      headers: signed.headers,
      expiresAt: signed.expiresAt.toISOString(),
      maxBytes: input.sizeBytes,
    };
  }

  async completeUpload(userId: string, uploadId: string) {
    const upload = await this.prisma.mediaUpload.findFirst({ where: { id: uploadId, userId } });
    if (!upload) throw new NotFoundException({ code: 'UPLOAD_NOT_FOUND', message: 'درخواست بارگذاری پیدا نشد.' });
    if (upload.status === 'COMPLETED' || upload.status === 'PROCESSING') {
      return { uploadId: upload.id, status: upload.status.toLowerCase() };
    }
    if (upload.expiresAt && upload.expiresAt < new Date()) {
      throw new BadRequestException({ code: 'UPLOAD_EXPIRED', message: 'مهلت بارگذاری به پایان رسیده است.' });
    }
    const isPublic = PUBLIC_TYPES.has(upload.type);
    const disk = this.storage.disk(isPublic ? 'public' : 'private');
    let stat: { size: number; contentType: string };
    try {
      stat = await disk.stat(upload.storageKey);
    } catch {
      throw new BadRequestException({
        code: 'UPLOAD_NOT_FOUND_IN_STORAGE',
        message: 'فایل در فضای ذخیره‌سازی پیدا نشد. بارگذاری را کامل کنید.',
      });
    }
    if (stat.size !== upload.sizeBytes) {
      throw new BadRequestException({ code: 'UPLOAD_SIZE_MISMATCH', message: 'حجم فایل با درخواست اولیه یکسان نیست.' });
    }
    if (!stat.contentType.toLowerCase().startsWith(upload.mimeType.toLowerCase().split(';')[0])) {
      throw new BadRequestException({ code: 'UPLOAD_TYPE_MISMATCH', message: 'نوع فایل با درخواست اولیه یکسان نیست.' });
    }
    const asset = await this.prisma.$transaction(async (tx) => {
      const created = await tx.mediaAsset.create({
        data: {
          titleId: upload.titleId,
          episodeId: upload.episodeId,
          type: upload.type,
          bucket: isPublic
            ? (this.config.get<string>('S3_PUBLIC_BUCKET') ?? 'pardeh-public')
            : (this.config.get<string>('S3_PRIVATE_BUCKET') ?? 'pardeh-private'),
          key: upload.storageKey,
          url: isPublic ? disk.url(upload.storageKey) : null,
          mimeType: upload.mimeType,
          sizeBytes: upload.sizeBytes,
          files: {
            create: {
              variant: 'original',
              storageKey: upload.storageKey,
              mimeType: upload.mimeType,
              sizeBytes: upload.sizeBytes,
            },
          },
        },
      });
      await tx.mediaUpload.update({
        where: { id: upload.id },
        data: { status: 'QUEUED' },
      });
      await tx.mediaProcessingJob.create({
        data: { mediaUploadId: upload.id, status: 'QUEUED' },
      });
      return created;
    });
    const jobId = await this.queue.enqueueMediaProcessing(upload.id);
    return {
      uploadId: upload.id,
      assetId: asset.id,
      status: 'queued',
      jobId,
    };
  }

  async uploadStatus(userId: string, uploadId: string) {
    const upload = await this.prisma.mediaUpload.findFirst({
      where: { id: uploadId, userId },
      include: { processingJob: true },
    });
    if (!upload) throw new NotFoundException({ code: 'UPLOAD_NOT_FOUND', message: 'درخواست بارگذاری پیدا نشد.' });
    return {
      uploadId: upload.id,
      status: upload.status.toLowerCase(),
      job: upload.processingJob
        ? {
            status: upload.processingJob.status.toLowerCase(),
            progress: upload.processingJob.progress,
            attempts: upload.processingJob.attempts,
            error: upload.processingJob.errorMessage,
          }
        : null,
    };
  }

  async signedDownload(userId: string, assetId: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id: assetId } });
    if (!asset) throw new NotFoundException({ code: 'ASSET_NOT_FOUND', message: 'فایل پیدا نشد.' });
    const owner = await this.prisma.mediaUpload.findFirst({
      where: { userId, storageKey: asset.key },
    });
    if (!owner) {
      throw new BadRequestException({ code: 'ASSET_FORBIDDEN', message: 'به این فایل دسترسی ندارید.' });
    }
    const disk = this.storage.disk(asset.url ? 'public' : 'private');
    const url = asset.url ?? (await disk.signedUrl(asset.key, { expiresIn: '10m', disposition: 'inline' }));
    return { assetId: asset.id, url, expiresIn: 600 };
  }
}
