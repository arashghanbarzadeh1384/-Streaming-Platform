import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';

export const MEDIA_QUEUE = 'media-processing';

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(@InjectQueue(MEDIA_QUEUE) private readonly mediaQueue: Queue) {}

  async enqueueMediaProcessing(uploadId: string): Promise<string | null> {
    try {
      const job = await this.mediaQueue.add(
        'process-video',
        { uploadId },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      );
      return job.id ? String(job.id) : null;
    } catch (error) {
      this.logger.error(
        `Unable to enqueue media job for ${uploadId}: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
      return null;
    }
  }
}
