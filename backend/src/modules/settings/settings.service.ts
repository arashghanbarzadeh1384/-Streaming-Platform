import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { resetAndSeedDemoData } from '../../database/demo-seed.js';

export interface SettingsUpdateInput {
  settings?: Record<string, unknown>;
  features?: Array<{ key: string; enabled: boolean; description?: string }>;
}

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    const [settings, features] = await Promise.all([
      this.prisma.systemSetting.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] }),
      this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } }),
    ]);
    return {
      settings: Object.fromEntries(settings.map((setting) => [setting.key, setting.value])),
      groups: settings.reduce<Record<string, Record<string, unknown>>>((groups, setting) => {
        groups[setting.group] ??= {};
        groups[setting.group][setting.key] = setting.value;
        return groups;
      }, {}),
      features: features.map((feature) => ({
        key: feature.key,
        enabled: feature.enabled,
        description: feature.description,
        updatedAt: feature.updatedAt.toISOString(),
      })),
    };
  }

  async getPublic() {
    const settings = await this.prisma.systemSetting.findMany({
      where: { key: { in: ['brand', 'seo', 'language', 'theme', 'playback', 'homepage'] } },
    });
    const features = await this.prisma.featureFlag.findMany({ where: { enabled: true } });
    return {
      ...Object.fromEntries(settings.map((setting) => [setting.key, setting.value])),
      features: Object.fromEntries(features.map((feature) => [feature.key, true])),
    };
  }

  async update(input: SettingsUpdateInput) {
    const entries = Object.entries(input.settings ?? {});
    await this.prisma.$transaction(async (tx) => {
      for (const [key, value] of entries) {
        const group = key.split('.')[0] || 'general';
        await tx.systemSetting.upsert({
          where: { key },
          create: { key, value: value as Prisma.InputJsonValue, group },
          update: { value: value as Prisma.InputJsonValue, group },
        });
      }
      for (const feature of input.features ?? []) {
        await tx.featureFlag.upsert({
          where: { key: feature.key },
          create: {
            key: feature.key,
            enabled: feature.enabled,
            description: feature.description ?? null,
          },
          update: {
            enabled: feature.enabled,
            ...(feature.description !== undefined ? { description: feature.description } : {}),
          },
        });
      }
    });
    return this.getAll();
  }

  async resetDemoData() {
    return resetAndSeedDemoData(this.prisma);
  }
}
