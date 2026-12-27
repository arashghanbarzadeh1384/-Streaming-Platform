import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { paginationMeta } from '../../common/auth-user.js';
import { PrismaService } from '../../database/prisma.service.js';
import { EntitlementService } from './entitlement.service.js';
import { MockPaymentProvider } from './payment-provider.js';

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementService,
    private readonly provider: MockPaymentProvider,
  ) {}

  async plans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: [{ price: 'asc' }],
      include: { features: { orderBy: { order: 'asc' } } },
    });
    return plans.map((plan) => ({
      id: plan.id,
      slug: plan.id.replace(/^plan-/, ''),
      name: plan.name,
      description: plan.description,
      price: plan.price,
      currency: plan.currency,
      period: plan.interval.toLowerCase(),
      quality: plan.quality,
      screens: plan.screens,
      downloads: plan.downloads,
      features: plan.features.map((feature) => feature.label),
      popular: plan.popular,
      accent: plan.accent,
      active: plan.active,
    }));
  }

  async mySubscription(userId: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { userId },
      orderBy: { expiresAt: 'desc' },
      include: {
        plan: { include: { features: { orderBy: { order: 'asc' } } } },
        invoices: { orderBy: { issuedAt: 'desc' }, take: 10 },
      },
    });
    if (!subscription) return null;
    return {
      id: subscription.id,
      userId: subscription.userId,
      planId: subscription.planId,
      plan: {
        id: subscription.plan.id,
        name: subscription.plan.name,
        quality: subscription.plan.quality,
        screens: subscription.plan.screens,
        downloads: subscription.plan.downloads,
        price: subscription.plan.price,
        currency: subscription.plan.currency,
        features: subscription.plan.features.map((feature) => feature.label),
      },
      status: subscription.status.toLowerCase(),
      startedAt: subscription.startedAt.toISOString(),
      expiresAt: subscription.expiresAt.toISOString(),
      autoRenew: subscription.autoRenew,
      cancelledAt: subscription.cancelledAt?.toISOString() ?? null,
      invoices: subscription.invoices.map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        amount: invoice.amount,
        currency: invoice.currency,
        status: invoice.status.toLowerCase(),
        issuedAt: invoice.issuedAt.toISOString(),
        paidAt: invoice.paidAt?.toISOString() ?? null,
      })),
    };
  }

  async checkout(userId: string, planId: string, idempotencyKey?: string) {
    if (!planId) {
      throw new BadRequestException({ code: 'PLAN_REQUIRED', message: 'Ø·Ø±Ø­ Ø§Ø´ØªØ±Ø§Ú© Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.' });
    }
    const plan = await this.prisma.subscriptionPlan.findFirst({ where: { id: planId, active: true } });
    if (!plan) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'طرح اشتراک پیدا نشد.' });
    const key = idempotencyKey?.trim() || randomUUID();
    const existing = await this.prisma.paymentTransaction.findUnique({ where: { idempotencyKey: key } });
    if (existing) {
      if (existing.userId !== userId) {
        throw new BadRequestException({ code: 'IDEMPOTENCY_CONFLICT', message: 'کلید درخواست تکراری است.' });
      }
      return {
        transactionId: existing.id,
        providerTransactionId: existing.providerTransactionId,
        amount: existing.amount,
        currency: existing.currency,
        status: existing.status.toLowerCase(),
        checkoutUrl: `/plans?payment=mock&transaction=${encodeURIComponent(existing.id)}`,
      };
    }
    const transactionId = randomUUID();
    const checkout = await this.provider.createCheckout({
      transactionId,
      amount: plan.price,
      currency: plan.currency,
      planName: plan.name,
    });
    await this.prisma.paymentTransaction.create({
      data: {
        id: transactionId,
        userId,
        planId: plan.id,
        provider: this.provider.name,
        providerTransactionId: checkout.providerTransactionId,
        amount: plan.price,
        currency: plan.currency,
        status: 'PENDING',
        idempotencyKey: key,
      },
    });
    return {
      transactionId,
      providerTransactionId: checkout.providerTransactionId,
      providerToken: checkout.providerToken,
      amount: plan.price,
      currency: plan.currency,
      status: 'pending',
      checkoutUrl: checkout.checkoutUrl,
      mockConfirmUrl: '/api/v1/payments/mock/confirm',
    };
  }

  async confirmMockPayment(input: {
    transactionId: string;
    providerTransactionId: string;
    providerToken: string;
    outcome: 'success' | 'failure';
  }) {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: input.transactionId },
    });
    if (!transaction || transaction.providerTransactionId !== input.providerTransactionId) {
      throw new NotFoundException({ code: 'TRANSACTION_NOT_FOUND', message: 'تراکنش پیدا نشد.' });
    }
    const expected = this.provider.sign(`${input.transactionId}:${input.providerTransactionId}`);
    if (expected !== input.providerToken) {
      throw new BadRequestException({ code: 'INVALID_PROVIDER_TOKEN', message: 'توکن درگاه معتبر نیست.' });
    }
    const eventId = `mock_${input.transactionId}_${input.outcome}`;
    const payload: {
      eventId: string;
      transactionId: string;
      providerTransactionId: string;
      status: 'SUCCEEDED' | 'FAILED';
    } = {
      eventId,
      transactionId: input.transactionId,
      providerTransactionId: input.providerTransactionId,
      status: input.outcome === 'success' ? 'SUCCEEDED' : 'FAILED',
    };
    const raw = JSON.stringify(payload);
    return this.processWebhook(raw, this.provider.sign(raw), payload);
  }

  async processWebhook(rawPayload: string, signature: string | undefined, payload: {
    eventId: string;
    transactionId: string;
    providerTransactionId: string;
    status: 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  }) {
    if (!this.provider.verifyWebhook(rawPayload, signature)) {
      throw new BadRequestException({ code: 'INVALID_WEBHOOK_SIGNATURE', message: 'امضای وب‌هوک معتبر نیست.' });
    }
    const existing = await this.prisma.paymentWebhook.findUnique({
      where: { provider_providerEventId: { provider: this.provider.name, providerEventId: payload.eventId } },
    });
    if (existing?.processedAt) {
      return { processed: true, idempotent: true };
    }
    const webhook = existing
      ? existing
      : await this.prisma.paymentWebhook.create({
          data: {
            provider: this.provider.name,
            providerEventId: payload.eventId,
            payload,
            signatureValid: true,
          },
        });
    try {
      await this.applyPaymentEvent(payload);
      await this.prisma.paymentWebhook.update({
        where: { id: webhook.id },
        data: { processedAt: new Date(), processingError: null },
      });
      return { processed: true, idempotent: false };
    } catch (error) {
      await this.prisma.paymentWebhook.update({
        where: { id: webhook.id },
        data: { processingError: error instanceof Error ? error.message : 'unknown error' },
      });
      throw error;
    }
  }

  private async applyPaymentEvent(payload: {
    transactionId: string;
    providerTransactionId: string;
    status: 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  }) {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: payload.transactionId },
      include: { subscription: true },
    });
    if (!transaction) throw new NotFoundException({ code: 'TRANSACTION_NOT_FOUND', message: 'تراکنش پیدا نشد.' });
    if (transaction.status === payload.status) return;
    if (payload.status === 'FAILED') {
      await this.prisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: { status: 'FAILED', failureReason: 'mock_provider_declined' },
      });
      return;
    }
    if (payload.status === 'REFUNDED') {
      await this.prisma.paymentTransaction.update({ where: { id: transaction.id }, data: { status: 'REFUNDED' } });
      if (transaction.subscriptionId) {
        await this.prisma.subscription.update({
          where: { id: transaction.subscriptionId },
          data: { status: 'CANCELLED', cancelledAt: new Date(), autoRenew: false },
        });
      }
      return;
    }
    let subscriptionId = transaction.subscriptionId;
    if (!subscriptionId) {
      const selectedPlan = transaction.planId
        ? await this.prisma.subscriptionPlan.findUnique({ where: { id: transaction.planId } })
        : null;
      if (!selectedPlan) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'طرح اشتراک پیدا نشد.' });
      const now = new Date();
      const expiresAt = new Date(now);
      if (selectedPlan.interval === 'YEARLY') expiresAt.setFullYear(expiresAt.getFullYear() + 1);
      else expiresAt.setMonth(expiresAt.getMonth() + 1);
      const subscription = await this.prisma.subscription.create({
        data: {
          userId: transaction.userId,
          planId: selectedPlan.id,
          status: 'ACTIVE',
          startedAt: now,
          expiresAt,
          autoRenew: true,
          events: { create: { type: 'activated', payload: { transactionId: transaction.id } } },
        },
      });
      subscriptionId = subscription.id;
      await this.entitlements.grantPlanEntitlements(transaction.userId, selectedPlan.id, now, expiresAt);
    }
    await this.prisma.$transaction([
      this.prisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: { status: 'SUCCEEDED', subscriptionId },
      }),
      this.prisma.invoice.create({
        data: {
          userId: transaction.userId,
          subscriptionId,
          transactionId: transaction.id,
          number: `PRD-${new Date().getFullYear()}-${transaction.id.slice(0, 8).toUpperCase()}`,
          amount: transaction.amount,
          currency: transaction.currency,
          status: 'SUCCEEDED',
          paidAt: new Date(),
        },
      }),
    ]);
  }

  async cancel(userId: string) {
    const subscription = await this.entitlements.activeSubscription(userId);
    if (!subscription) throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'اشتراک فعالی پیدا نشد.' });
    await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'CANCELLED',
        autoRenew: false,
        cancelledAt: new Date(),
        events: { create: { type: 'cancelled' } },
      },
    });
    return { cancelled: true, accessUntil: subscription.expiresAt.toISOString() };
  }

  async invoices(userId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { userId },
      orderBy: { issuedAt: 'desc' },
    });
    return invoices.map((invoice) => ({
      id: invoice.id,
      number: invoice.number,
      amount: invoice.amount,
      currency: invoice.currency,
      status: invoice.status.toLowerCase(),
      issuedAt: invoice.issuedAt.toISOString(),
      paidAt: invoice.paidAt?.toISOString() ?? null,
    }));
  }

  async adminSubscriptions(query: { q?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      ...(query.status ? { status: query.status.toUpperCase() as 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED' | 'PAST_DUE' } : {}),
      ...(query.q
        ? {
            OR: [
              { user: { name: { contains: query.q, mode: 'insensitive' as const } } },
              { user: { email: { contains: query.q, mode: 'insensitive' as const } } },
              { plan: { name: { contains: query.q, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };
    const [total, subscriptions] = await this.prisma.$transaction([
      this.prisma.subscription.count({ where }),
      this.prisma.subscription.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { id: true, name: true, email: true } }, plan: true },
      }),
    ]);
    return {
      items: subscriptions.map((subscription) => ({
        id: subscription.id,
        userId: subscription.userId,
        userName: subscription.user.name,
        userEmail: subscription.user.email,
        planId: subscription.planId,
        planName: subscription.plan.name,
        status: subscription.status.toLowerCase(),
        startedAt: subscription.startedAt.toISOString(),
        expiresAt: subscription.expiresAt.toISOString(),
        autoRenew: subscription.autoRenew,
        cancelledAt: subscription.cancelledAt?.toISOString() ?? null,
      })),
      meta: paginationMeta(page, pageSize, total),
    };
  }

  async adminPlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      orderBy: [{ active: 'desc' }, { price: 'asc' }],
      include: {
        features: { orderBy: { order: 'asc' } },
        _count: { select: { subscriptions: true } },
      },
    });
    return plans.map((plan) => ({
      id: plan.id,
      slug: plan.id.replace(/^plan-/, ''),
      name: plan.name,
      description: plan.description,
      price: plan.price,
      currency: plan.currency,
      period: plan.interval.toLowerCase(),
      quality: plan.quality,
      screens: plan.screens,
      downloads: plan.downloads,
      features: plan.features.map((feature) => feature.label),
      popular: plan.popular,
      accent: plan.accent,
      active: plan.active,
      subscriberCount: plan._count.subscriptions,
    }));
  }

  async createPlan(input: {
    name: string;
    description: string;
    price: number;
    currency?: string;
    period?: 'monthly' | 'yearly';
    quality: string;
    screens: number;
    downloads?: boolean;
    features?: string[];
    popular?: boolean;
    accent?: string;
    active?: boolean;
  }) {
    const plan = await this.prisma.subscriptionPlan.create({
      data: {
        name: input.name,
        description: input.description,
        price: input.price,
        currency: input.currency ?? 'IRR',
        interval: input.period === 'yearly' ? 'YEARLY' : 'MONTHLY',
        quality: input.quality,
        screens: input.screens,
        downloads: input.downloads ?? false,
        popular: input.popular ?? false,
        accent: input.accent ?? '#ff6b57',
        active: input.active ?? true,
        features: input.features?.length
          ? { create: input.features.map((label, order) => ({ label, order })) }
          : undefined,
      },
      include: { features: true },
    });
    return plan;
  }

  async updatePlan(
    id: string,
    input: Partial<{
      name: string;
      description: string;
      price: number;
      currency: string;
      period: 'monthly' | 'yearly';
      quality: string;
      screens: number;
      downloads: boolean;
      features: string[];
      popular: boolean;
      accent: string;
      active: boolean;
    }>,
  ) {
    const existing = await this.prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'طرح اشتراک پیدا نشد.' });
    await this.prisma.$transaction(async (tx) => {
      await tx.subscriptionPlan.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.price !== undefined ? { price: input.price } : {}),
          ...(input.currency !== undefined ? { currency: input.currency } : {}),
          ...(input.period !== undefined ? { interval: input.period === 'yearly' ? 'YEARLY' : 'MONTHLY' } : {}),
          ...(input.quality !== undefined ? { quality: input.quality } : {}),
          ...(input.screens !== undefined ? { screens: input.screens } : {}),
          ...(input.downloads !== undefined ? { downloads: input.downloads } : {}),
          ...(input.popular !== undefined ? { popular: input.popular } : {}),
          ...(input.accent !== undefined ? { accent: input.accent } : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
        },
      });
      if (input.features) {
        await tx.subscriptionPlanFeature.deleteMany({ where: { planId: id } });
        if (input.features.length) {
          await tx.subscriptionPlanFeature.createMany({
            data: input.features.map((label, order) => ({ planId: id, label, order })),
          });
        }
      }
    });
    return this.adminPlans().then((plans) => plans.find((plan) => plan.id === id));
  }

  async deletePlan(id: string) {
    const count = await this.prisma.subscription.count({ where: { planId: id } });
    if (count > 0) {
      throw new BadRequestException({
        code: 'PLAN_IN_USE',
        message: 'طرح دارای اشتراک فعال است؛ به‌جای حذف آن را غیرفعال کنید.',
      });
    }
    const result = await this.prisma.subscriptionPlan.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'PLAN_NOT_FOUND', message: 'طرح اشتراک پیدا نشد.' });
    return { deleted: true };
  }

  async adminUpdateSubscription(id: string, input: { status?: string; autoRenew?: boolean; planId?: string }) {
    const subscription = await this.prisma.subscription.findUnique({ where: { id } });
    if (!subscription) throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'اشتراک پیدا نشد.' });
    const updated = await this.prisma.subscription.update({
      where: { id },
      data: {
        ...(input.status ? { status: input.status.toUpperCase() as 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED' | 'PAST_DUE' } : {}),
        ...(input.autoRenew !== undefined ? { autoRenew: input.autoRenew } : {}),
        ...(input.planId ? { planId: input.planId } : {}),
      },
      include: { plan: true, user: true },
    });
    if (input.status?.toLowerCase() === 'active' || input.planId) {
      await this.entitlements.grantPlanEntitlements(updated.userId, updated.planId, updated.startedAt, updated.expiresAt);
    }
    return updated;
  }

  async adminDeleteSubscription(id: string) {
    const result = await this.prisma.subscription.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'اشتراک پیدا نشد.' });
    return { deleted: true };
  }

  async adminPayments(query: { q?: string; status?: string; page?: number; pageSize?: number }) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where = {
      ...(query.status ? { status: query.status.toUpperCase() as 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED' } : {}),
      ...(query.q
        ? {
            OR: [
              { providerTransactionId: { contains: query.q, mode: 'insensitive' as const } },
              { user: { email: { contains: query.q, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };
    const [total, payments] = await this.prisma.$transaction([
      this.prisma.paymentTransaction.count({ where }),
      this.prisma.paymentTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { id: true, name: true, email: true } }, subscription: { include: { plan: true } } },
      }),
    ]);
    return {
      items: payments.map((payment) => ({
        id: payment.id,
        userId: payment.userId,
        userName: payment.user.name,
        userEmail: payment.user.email,
        provider: payment.provider,
        providerTransactionId: payment.providerTransactionId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status.toLowerCase(),
        planName: payment.subscription?.plan.name ?? null,
        failureReason: payment.failureReason,
        createdAt: payment.createdAt.toISOString(),
      })),
      meta: paginationMeta(page, pageSize, total),
    };
  }
}
