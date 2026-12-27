import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { LocalDisk, S3Disk, StorageModule } from '@nestjs/storage';
import { MediaController } from './media.controller.js';
import { MediaService } from './media.service.js';
import { MEDIA_QUEUE, QueueService } from './queue.service.js';

@Module({
  imports: [
    BullModule.registerQueue({ name: MEDIA_QUEUE }),
    StorageModule.forRootAsync({
      imports: [],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        if (config.get<string>('STORAGE_DRIVER') === 'local') {
          return {
            default: 'private',
            disks: {
              public: new LocalDisk({ root: 'storage/public', publicUrl: config.get<string>('APP_URL') }),
              private: new LocalDisk({ root: 'storage/private' }),
            },
          };
        }
        const credentials = {
          accessKeyId: config.getOrThrow<string>('S3_ACCESS_KEY'),
          secretAccessKey: config.getOrThrow<string>('S3_SECRET_KEY'),
        };
        return {
          default: 'private',
          disks: {
            public: new S3Disk({
              bucket: config.getOrThrow<string>('S3_PUBLIC_BUCKET'),
              region: config.get<string>('S3_REGION'),
              endpoint: config.getOrThrow<string>('S3_ENDPOINT'),
              forcePathStyle: true,
              credentials,
              publicUrl: config.getOrThrow<string>('S3_PUBLIC_URL'),
            }),
            private: new S3Disk({
              bucket: config.getOrThrow<string>('S3_PRIVATE_BUCKET'),
              region: config.get<string>('S3_REGION'),
              endpoint: config.getOrThrow<string>('S3_ENDPOINT'),
              forcePathStyle: true,
              credentials,
            }),
          },
        };
      },
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService, QueueService],
  exports: [MediaService, QueueService, StorageModule],
})
export class MediaModule {}
