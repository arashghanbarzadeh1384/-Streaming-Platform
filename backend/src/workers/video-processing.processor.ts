import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Storage } from '@nestjs/storage';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { Job } from 'bullmq';
import { PrismaService } from '../database/prisma.service.js';
import { MEDIA_QUEUE } from '../modules/media/queue.service.js';

interface ProbeResult {
  duration: number;
  width: number;
  height: number;
}

@Processor(MEDIA_QUEUE, { concurrency: 2 })
export class VideoProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessingProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: Storage,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<{ uploadId: string }>): Promise<{ completed: boolean }> {
    const upload = await this.prisma.mediaUpload.findUnique({
      where: { id: job.data.uploadId },
      include: { processingJob: true },
    });
    if (!upload) throw new Error(`Media upload ${job.data.uploadId} not found`);
    const jobRow = upload.processingJob;
    if (!jobRow) throw new Error(`Processing job for ${upload.id} not found`);
    if (jobRow.status === 'COMPLETED') return { completed: true };

    const workDir = join(tmpdir(), `pardeh-media-${upload.id}`);
    await mkdir(workDir, { recursive: true });
    await this.prisma.$transaction([
      this.prisma.mediaProcessingJob.update({
        where: { id: jobRow.id },
        data: {
          status: 'PROCESSING',
          progress: 5,
          attempts: { increment: 1 },
          startedAt: new Date(),
          errorMessage: null,
        },
      }),
      this.prisma.mediaUpload.update({ where: { id: upload.id }, data: { status: 'PROCESSING' } }),
    ]);

    try {
      if (upload.type !== 'VIDEO' && upload.type !== 'TRAILER') {
        await this.markCompleted(upload.id, jobRow.id);
        return { completed: true };
      }
      const disk = this.storage.disk('private');
      const sourcePath = join(workDir, 'source');
      const download = await disk.get(upload.storageKey);
      await pipeline(download.body, createWriteStream(sourcePath));
      await this.updateProgress(jobRow.id, 15);

      const probe = await this.probe(sourcePath);
      const targetHeights = [360, 480, 720, 1080].filter((height) => height <= Math.max(probe.height, 360));
      const asset = await this.prisma.mediaAsset.findFirst({
        where: { key: upload.storageKey },
        include: { files: true },
      });
      if (!asset) throw new Error('Media asset not found');
      const mediaFile = asset.files[0] ?? (await this.prisma.mediaFile.create({
        data: {
          assetId: asset.id,
          variant: 'original',
          storageKey: upload.storageKey,
          mimeType: upload.mimeType,
          sizeBytes: upload.sizeBytes,
        },
      }));

      const ffmpeg = this.config.get<string>('FFMPEG_PATH') ?? 'ffmpeg';
      for (let index = 0; index < targetHeights.length; index += 1) {
        const height = targetHeights[index];
        const variantDir = join(workDir, `${height}p`);
        await mkdir(variantDir, { recursive: true });
        const playlistPath = join(variantDir, 'index.m3u8');
        await this.run(
          ffmpeg,
          [
            '-y',
            '-i',
            sourcePath,
            '-vf',
            `scale=-2:${height}`,
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            height >= 1080 ? '20' : '23',
            '-c:a',
            'aac',
            '-b:a',
            height >= 720 ? '160k' : '96k',
            '-f',
            'hls',
            '-hls_time',
            '6',
            '-hls_playlist_type',
            'vod',
            '-hls_segment_filename',
            join(variantDir, 'segment_%05d.ts'),
            playlistPath,
          ],
        );
        const files = await readdir(variantDir);
        for (const file of files) {
          const bytes = await import('node:fs/promises').then((fs) => fs.readFile(join(variantDir, file)));
          await disk.put(`hls/${upload.id}/${height}p/${file}`, bytes, {
            contentType: file.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t',
            cacheControl: 'public, max-age=31536000, immutable',
          });
        }
        const bitrateKbps = height >= 1080 ? 5000 : height >= 720 ? 2800 : height >= 480 ? 1400 : 800;
        await this.prisma.mediaRendition.upsert({
          where: { id: `${mediaFile.id}-${height}p` },
          create: {
            id: `${mediaFile.id}-${height}p`,
            mediaFileId: mediaFile.id,
            resolution: `${height}p`,
            bitrateKbps,
            codec: 'h264/aac',
            hlsPlaylistKey: `hls/${upload.id}/${height}p/index.m3u8`,
          },
          update: {
            bitrateKbps,
            hlsPlaylistKey: `hls/${upload.id}/${height}p/index.m3u8`,
          },
        });
        await this.updateProgress(jobRow.id, 20 + Math.round(((index + 1) / targetHeights.length) * 75));
      }
      await this.markCompleted(upload.id, jobRow.id);
      this.logger.log(`Processed media upload ${upload.id} (${probe.duration.toFixed(1)}s, ${probe.width}x${probe.height})`);
      return { completed: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown processing error';
      await this.prisma.$transaction([
        this.prisma.mediaProcessingJob.update({
          where: { id: jobRow.id },
          data: { status: 'FAILED', errorMessage: message.slice(0, 2000) },
        }),
        this.prisma.mediaUpload.update({ where: { id: upload.id }, data: { status: 'FAILED' } }),
      ]);
      throw error;
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  private async updateProgress(jobId: string, progress: number): Promise<void> {
    await this.prisma.mediaProcessingJob.update({ where: { id: jobId }, data: { progress } });
  }

  private async markCompleted(uploadId: string, jobId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.mediaProcessingJob.update({
        where: { id: jobId },
        data: { status: 'COMPLETED', progress: 100, completedAt: new Date() },
      }),
      this.prisma.mediaUpload.update({ where: { id: uploadId }, data: { status: 'COMPLETED' } }),
    ]);
  }

  private run(command: string, args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'] });
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
        if (stderr.length > 12_000) stderr = stderr.slice(-12_000);
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`${command} exited with code ${code}: ${stderr.slice(-1000)}`));
      });
    });
  }

  private async probe(inputPath: string): Promise<ProbeResult> {
    const ffprobe = this.config.get<string>('FFPROBE_PATH') ?? 'ffprobe';
    return new Promise((resolve, reject) => {
      const child = spawn(
        ffprobe,
        ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', inputPath],
        { stdio: ['ignore', 'pipe', 'pipe'] },
      );
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (chunk: Buffer) => {
        stdout += chunk.toString();
      });
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`ffprobe failed: ${stderr.slice(-1000)}`));
          return;
        }
        try {
          const parsed = JSON.parse(stdout) as {
            format?: { duration?: string };
            streams?: Array<{ codec_type?: string; width?: number; height?: number }>;
          };
          const video = parsed.streams?.find((stream) => stream.codec_type === 'video');
          resolve({
            duration: Number(parsed.format?.duration ?? 0),
            width: video?.width ?? 0,
            height: video?.height ?? 0,
          });
        } catch (error) {
          reject(error);
        }
      });
    });
  }
}
