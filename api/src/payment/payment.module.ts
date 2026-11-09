import { Module } from '@nestjs/common';
import {
  CodPaymentProvider,
  DemoCardPaymentProvider,
  PayHerePaymentProvider,
  StripePaymentProvider,
} from './providers';

@Module({
  providers: [
    CodPaymentProvider,
    DemoCardPaymentProvider,
    PayHerePaymentProvider,
    StripePaymentProvider,
  ],
  exports: [
    CodPaymentProvider,
    DemoCardPaymentProvider,
    PayHerePaymentProvider,
    StripePaymentProvider,
  ],
})
export class PaymentModule {}
