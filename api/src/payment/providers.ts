import { Injectable } from '@nestjs/common';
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

@Injectable()
export class PayHerePaymentProvider implements PaymentProvider {
  readonly name = 'payhere';

  async createPayment(): Promise<PaymentResult> {
    return {
      success: false,
      error:
        'PayHere sandbox not configured. Set PAYMENT_PROVIDER_PAYHERE=true and provide credentials.',
      provider: 'payhere',
    };
  }

  async verifyPayment(): Promise<PaymentResult> {
    return {
      success: false,
      error: 'PayHere sandbox not configured.',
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
