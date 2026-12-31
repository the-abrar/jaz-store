export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  error?: string;
  lastFour?: string;
  provider: string;
  redirect?: {
    url: string;
    method: 'POST';
    fields: Record<string, string>;
  };
}

export interface PaymentProvider {
  name: string;
  createPayment(
    amount: number,
    currency: string,
    metadata: Record<string, unknown>,
  ): Promise<PaymentResult>;
  verifyPayment(transactionId: string): Promise<PaymentResult>;
}

export interface PaymentIntentData {
  amount: number;
  currency: string;
  orderId: string;
  customerEmail: string;
  metadata?: Record<string, unknown>;
}
