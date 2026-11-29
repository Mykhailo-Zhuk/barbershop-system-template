import { describe, expect, it } from 'vitest';
import {
  buildLiqPayPayload,
  buildWayForPaySignature,
  createPaymentCheckout,
  getActivePaymentProvider,
} from './adapter';

describe('Ukrainian payment adapter (Monobank / LiqPay / WayForPay / Pay at salon)', () => {
  it('defaults to pay_at_salon when no gateway secrets are configured', () => {
    expect(getActivePaymentProvider({})).toBe('pay_at_salon');
    const checkout = createPaymentCheckout(
      {
        orderId: 'ORD-1',
        amountUah: 1000,
        description: 'Подарунковий сертифікат',
        customerContact: 'client@tarven.example',
        returnUrl: 'https://tarven.example/cabinet',
      },
      {}
    );
    expect(checkout.provider).toBe('pay_at_salon');
    expect(checkout.mode).toBe('in_salon');
  });

  it('builds signed LiqPay payload when configured', () => {
    const env = {
      PAYMENT_PROVIDER: 'liqpay',
      LIQPAY_PUBLIC_KEY: 'sandbox_pub',
      LIQPAY_PRIVATE_KEY: 'sandbox_priv',
    };
    expect(getActivePaymentProvider(env)).toBe('liqpay');
    const { data, signature } = buildLiqPayPayload(
      {
        orderId: 'ORD-2',
        amountUah: 1500,
        description: 'Абонемент',
        customerContact: 'client@tarven.example',
        returnUrl: 'https://tarven.example/cabinet',
      },
      'sandbox_pub',
      'sandbox_priv'
    );
    expect(data.length).toBeGreaterThan(20);
    expect(signature.length).toBeGreaterThan(10);
  });

  it('builds deterministic WayForPay HMAC signature and activates Monobank when configured', () => {
    const sig1 = buildWayForPaySignature(['merchant', 'tarven.example', 'ORD-3', 1000], 'secret');
    const sig2 = buildWayForPaySignature(['merchant', 'tarven.example', 'ORD-3', 1000], 'secret');
    expect(sig1).toBe(sig2);
    expect(sig1).toMatch(/^[a-f0-9]{32}$/);

    const mono = createPaymentCheckout(
      {
        orderId: 'ORD-4',
        amountUah: 740,
        description: 'Стрижка',
        customerContact: 'client@tarven.example',
        returnUrl: 'https://tarven.example/cabinet',
      },
      { PAYMENT_PROVIDER: 'monobank', MONOBANK_TOKEN: 'test-token' }
    );
    expect(mono.provider).toBe('monobank');
    expect(mono.mode).toBe('redirect');
  });
});
