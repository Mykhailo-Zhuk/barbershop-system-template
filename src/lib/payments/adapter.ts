import crypto from 'node:crypto';
import type { PaymentProviderId } from '@/types/domain';

export interface PaymentCheckoutRequest {
  orderId: string;
  amountUah: number;
  description: string;
  customerContact: string;
  returnUrl: string;
}

export interface PaymentCheckoutResult {
  provider: PaymentProviderId;
  mode: 'in_salon' | 'redirect' | 'form_post';
  checkoutUrl?: string;
  formFields?: Record<string, string>;
  statusMessage: string;
}

export function getActivePaymentProvider(
  env: Record<string, string | undefined> = process.env
): PaymentProviderId {
  const configured = env.PAYMENT_PROVIDER;
  if (configured === 'monobank' && env.MONOBANK_TOKEN) return 'monobank';
  if (configured === 'liqpay' && env.LIQPAY_PUBLIC_KEY && env.LIQPAY_PRIVATE_KEY) return 'liqpay';
  if (configured === 'wayforpay' && env.WAYFORPAY_MERCHANT_ACCOUNT && env.WAYFORPAY_SECRET_KEY) {
    return 'wayforpay';
  }
  return 'pay_at_salon';
}

export function buildLiqPayPayload(
  req: PaymentCheckoutRequest,
  publicKey: string,
  privateKey: string
): { data: string; signature: string } {
  const payload = {
    public_key: publicKey,
    version: '3',
    action: 'pay',
    amount: req.amountUah,
    currency: 'UAH',
    description: req.description,
    order_id: req.orderId,
    result_url: req.returnUrl,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64');
  const signature = crypto
    .createHash('sha1')
    .update(`${privateKey}${data}${privateKey}`)
    .digest('base64');
  return { data, signature };
}

export function buildWayForPaySignature(
  fields: ReadonlyArray<string | number>,
  secretKey: string
): string {
  return crypto
    .createHmac('md5', secretKey)
    .update(fields.map(String).join(';'))
    .digest('hex');
}

export function createPaymentCheckout(
  req: PaymentCheckoutRequest,
  env: Record<string, string | undefined> = process.env
): PaymentCheckoutResult {
  const provider = getActivePaymentProvider(env);

  if (provider === 'liqpay' && env.LIQPAY_PUBLIC_KEY && env.LIQPAY_PRIVATE_KEY) {
    const { data, signature } = buildLiqPayPayload(
      req,
      env.LIQPAY_PUBLIC_KEY,
      env.LIQPAY_PRIVATE_KEY
    );
    return {
      provider: 'liqpay',
      mode: 'form_post',
      checkoutUrl: 'https://www.liqpay.ua/api/3/checkout',
      formFields: { data, signature },
      statusMessage: 'Готово до оплати через LiqPay.',
    };
  }

  if (provider === 'wayforpay' && env.WAYFORPAY_MERCHANT_ACCOUNT && env.WAYFORPAY_SECRET_KEY) {
    const orderDate = Math.floor(Date.now() / 1000);
    const domain = new URL(req.returnUrl).hostname;
    const merchantSignature = buildWayForPaySignature(
      [
        env.WAYFORPAY_MERCHANT_ACCOUNT,
        domain,
        req.orderId,
        orderDate,
        req.amountUah,
        'UAH',
        req.description,
        1,
        req.amountUah,
      ],
      env.WAYFORPAY_SECRET_KEY
    );
    return {
      provider: 'wayforpay',
      mode: 'form_post',
      checkoutUrl: 'https://secure.wayforpay.com/pay',
      formFields: {
        merchantAccount: env.WAYFORPAY_MERCHANT_ACCOUNT,
        merchantDomainName: domain,
        orderReference: req.orderId,
        orderDate: String(orderDate),
        amount: String(req.amountUah),
        currency: 'UAH',
        merchantSignature,
      },
      statusMessage: 'Готово до оплати через WayForPay.',
    };
  }

  if (provider === 'monobank' && env.MONOBANK_TOKEN) {
    return {
      provider: 'monobank',
      mode: 'redirect',
      checkoutUrl: 'https://api.monobank.ua/api/merchant/invoice/create',
      statusMessage: 'Monobank Acquiring активовано (інвойс створюється на сервері).',
    };
  }

  return {
    provider: 'pay_at_salon',
    mode: 'in_salon',
    statusMessage: 'Оплата на місці в салоні або за реквізитами після підтвердження адміністратора.',
  };
}
