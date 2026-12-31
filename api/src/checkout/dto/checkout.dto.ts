import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum PaymentMethod {
  COD = 'cod',
  DEMO_CARD = 'demo-card',
  PAYHERE = 'payhere',
}

export class CheckoutDto {
  @IsString()
  @IsNotEmpty()
  addressId!: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsString()
  cardNumber?: string;

  @IsOptional()
  @IsBoolean()
  agreeToTerms?: boolean;
}

export class CouponValidateDto {
  @IsString()
  @IsNotEmpty()
  code!: string;
}
