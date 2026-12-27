import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class EntitlementService {
  constructor(private readonly prisma: PrismaService) {}

  async activeSubscription(userId: string) {
    const now = new Date();
    return this.prisma.subscription.findFirst({
      where: {
        userId,
        OR: [
          { status: { in: ['ACTIVE', 'TRIAL'] }, expiresAt: { gt: now } },
          { status: 'CANCELLED', expiresAt: { gt: now } },
        ],
      },
      orderBy: { expiresAt: 'desc' },
      include: { plan: { include: { features: { orderBy: { order: 'asc' } } } } },
    });
  }

  async requireSubscription(userId: string) {
    const subscription = await this.activeSubscription(userId);
    if (!subscription) {
      throw new ForbiddenException({
        code: 'SUBSCRIPTION_REQUIRED',
        message: 'برای دسترسی به این محتوا به اشتراک فعال نیاز دارید.',
      });
    }
    return subscription;
  }

  async hasFeature(userId: string, feature: string): Promise<boolean> {
    const subscription = await this.activeSubscription(userId);
    if (!subscription) return false;
    const entitlement = await this.prisma.entitlement.findUnique({
      where: { userId_feature: { userId, feature } },
    });
    return Boolean(entitlement && (!entitlement.endsAt || entitlement.endsAt > new Date()));
  }

  async grantPlanEntitlements(userId: string, planId: string, startsAt: Date, endsAt: Date) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'طرح اشتراک پیدا نشد.' });
    const values: Array<[string, string]> = [
      ['quality', plan.quality],
      ['screens', String(plan.screens)],
      ['downloads', String(plan.downloads)],
    ];
    await this.prisma.$transaction(
      values.map(([feature, value]) =>
        this.prisma.entitlement.upsert({
          where: { userId_feature: { userId, feature } },
          create: { userId, planId, feature, value, startsAt, endsAt },
          update: { planId, value, startsAt, endsAt },
        }),
      ),
    );
  }

  async revokePlanEntitlements(userId: string) {
    await this.prisma.entitlement.deleteMany({ where: { userId } });
  }
}
