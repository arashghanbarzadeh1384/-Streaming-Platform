import type { ConfigService } from '@nestjs/config';
import { MockPaymentProvider } from './payment-provider.js';

function createConfig(): ConfigService {
  return {
    getOrThrow: () => 'test-webhook-secret-1234567890',
  } as unknown as ConfigService;
}

describe('MockPaymentProvider', () => {
  const provider = new MockPaymentProvider(createConfig());

  it('creates a checkout with a verifiable provider token', async () => {
    const checkout = await provider.createCheckout({
      transactionId: 'tx-1',
      amount: 100_000,
      currency: 'IRR',
      planName: 'Premium',
    });
    expect(checkout.providerTransactionId).toMatch(/^mock_/);
    expect(checkout.providerToken).toBe(provider.sign(`tx-1:${checkout.providerTransactionId}`));
    expect(checkout.checkoutUrl).toContain('tx-1');
  });

  it('verifies webhook signatures and rejects bad ones', () => {
    const payload = JSON.stringify({ eventId: 'evt-1', status: 'SUCCEEDED' });
    const signature = provider.sign(payload);
    expect(provider.verifyWebhook(payload, signature)).toBe(true);
    expect(provider.verifyWebhook(payload, 'bad-signature')).toBe(false);
    expect(provider.verifyWebhook(payload, undefined)).toBe(false);
  });
});
