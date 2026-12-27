import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { randomUUID } from 'node:crypto';
import { safeEqual } from '../../common/utils.js';

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: { transactionId: string; amount: number; currency: string; planName: string }): Promise<{
    providerTransactionId: string;
    providerToken: string;
    checkoutUrl: string;
  }>;
  verifyWebhook(payload: string, signature: string | undefined): boolean;
}

@Injectable()
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  private readonly secret: string;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('PAYMENT_WEBHOOK_SECRET');
  }

  async createCheckout(input: { transactionId: string; amount: number; currency: string; planName: string }) {
    const providerTransactionId = `mock_${randomUUID()}`;
    const providerToken = this.sign(`${input.transactionId}:${providerTransactionId}`);
    return {
      providerTransactionId,
      providerToken,
      checkoutUrl: `/plans?payment=mock&transaction=${encodeURIComponent(input.transactionId)}`,
    };
  }

  sign(value: string): string {
    return createHmac('sha256', this.secret).update(value).digest('hex');
  }

  verifyWebhook(payload: string, signature: string | undefined): boolean {
    if (!signature) return false;
    return safeEqual(this.sign(payload), signature);
  }
}
