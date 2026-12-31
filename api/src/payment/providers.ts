import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { config } from '../config/env';
import { PaymentProvider, PaymentResult } from './payment-provider.interface';

@Injectable()
export class CodPaymentProvider implements PaymentProvider {
  readonly name = 'cod';

  async createPayment(
    amount: number,
    currency: string,
    metadata: Record<string, unknown>,
  ): Promise<PaymentResult> {
    return {
      success: true,
      transactionId: `COD_${Date.now()}`,
      provider: 'cod',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentResult> {
    return {
      success: true,
      transactionId,
      provider: 'cod',
    };
  }
}

@Injectable()
export class DemoCardPaymentProvider implements PaymentProvider {
  readonly name = 'demo-card';

  async createPayment(
    amount: number,
    currency: string,
    metadata: Record<string, unknown>,
  ): Promise<PaymentResult> {
    const cardNumber = String(metadata.cardNumber ?? '').replace(/\s/g, '');
    const lastFour = cardNumber.slice(-4);

    // Demo card numbers: 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 fails
    if (cardNumber === '4242424242424242') {
      return {
        success: true,
        transactionId: `DEMO_${Date.now()}`,
        lastFour,
        provider: 'demo-card',
      };
    }

    if (cardNumber === '4000000000000002') {
      return {
        success: false,
        error: 'Card declined',
        lastFour,
        provider: 'demo-card',
      };
    }

    return {
      success: false,
      error: 'Invalid demo card number',
      lastFour,
      provider: 'demo-card',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentResult> {
    return {
      success: true,
      transactionId,
      provider: 'demo-card',
    };
  }
}

function md5(value: string): string {
  return createHash('md5').update(value).digest('hex');
}

function formatPayHereAmount(amount: number): string {
  return Number(amount).toFixed(2);
}

@Injectable()
export class PayHerePaymentProvider implements PaymentProvider {
  readonly name = 'payhere';

  createHash(
    merchantId: string,
    orderId: string,
    amount: number,
    currency: string,
    merchantSecret: string,
  ): string {
    const secretHash = md5(merchantSecret).toUpperCase();
    return md5(
      `${merchantId}${orderId}${formatPayHereAmount(amount)}${currency}${secretHash}`,
    ).toUpperCase();
  }

  verifyNotifySignature(input: {
    merchant_id: string;
    order_id: string;
    payhere_amount: string;
    payhere_currency: string;
    status_code: string;
    md5sig: string;
  }): boolean {
    const secret = config.payhereMerchantSecret;
    if (!secret) return false;
    const local = md5(
      `${input.merchant_id}${input.order_id}${input.payhere_amount}${input.payhere_currency}${input.status_code}${md5(secret).toUpperCase()}`,
    ).toUpperCase();
    return local === String(input.md5sig || '').toUpperCase();
  }

  async createPayment(
    amount: number,
    currency: string,
    metadata: Record<string, unknown>,
  ): Promise<PaymentResult> {
    const merchantId = config.payhereMerchantId;
    const merchantSecret = config.payhereMerchantSecret;
    if (!merchantId || !merchantSecret) {
      return {
        success: false,
        error: 'PayHere not configured. Set PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET.',
        provider: 'payhere',
      };
    }

    const orderId = String(metadata.orderId || '');
    if (!orderId) {
      return { success: false, error: 'Missing order ID for PayHere payment.', provider: 'payhere' };
    }

    const webUrl = config.webUrl.replace(/\/$/, '');
    const apiUrl = config.apiUrl.replace(/\/$/, '');
    const amountFormatted = formatPayHereAmount(amount);
    const hash = this.createHash(merchantId, orderId, amount, currency, merchantSecret);

    const buyer = (metadata.buyer as Record<string, string>) || {};
    const fields: Record<string, string> = {
      sandbox: config.payhereSandbox ? '1' : '0',
      merchant_id: merchantId,
      return_url: `${webUrl}/checkout/success?orderId=${encodeURIComponent(orderId)}&provider=payhere`,
      cancel_url: `${webUrl}/checkout?payment=cancelled&orderId=${encodeURIComponent(orderId)}`,
      notify_url: `${apiUrl}/checkout/payhere/notify`,
      order_id: orderId,
      items: String(metadata.itemsDescription || 'JAz Store order'),
      currency,
      amount: amountFormatted,
      first_name: buyer.firstName || 'Customer',
      last_name: buyer.lastName || '',
      email: buyer.email || '',
      phone: buyer.phone || '',
      address: buyer.address || '',
      city: buyer.city || '',
      country: buyer.country || 'Sri Lanka',
      hash,
    };

    return {
      success: true,
      transactionId: `PAYHERE_PENDING_${orderId}`,
      provider: 'payhere',
      redirect: {
        url: config.payhereSandbox
          ? 'https://sandbox.payhere.lk/pay/checkout'
          : 'https://www.payhere.lk/pay/checkout',
        method: 'POST',
        fields,
      },
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentResult> {
    return {
      success: true,
      transactionId,
      provider: 'payhere',
    };
  }
}

@Injectable()
export class StripePaymentProvider implements PaymentProvider {
  readonly name = 'stripe';

  async createPayment(): Promise<PaymentResult> {
    return {
      success: false,
      error: 'Stripe not configured. Set STRIPE_ENABLED=true and provide credentials.',
      provider: 'stripe',
    };
  }

  async verifyPayment(): Promise<PaymentResult> {
    return {
      success: false,
      error: 'Stripe not configured.',
      provider: 'stripe',
    };
  }
}

export const PAYMENT_PROVIDERS = {
  cod: CodPaymentProvider,
  'demo-card': DemoCardPaymentProvider,
  payhere: PayHerePaymentProvider,
  stripe: StripePaymentProvider,
} as const;
