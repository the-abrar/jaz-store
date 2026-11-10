import { IsString, IsNotEmpty, IsEnum, IsOptional, IsDecimal, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum RefundStatus {
  REQUESTED = 'REQUESTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  REFUNDED = 'REFUNDED',
}

export class CreateRefundDto {
  @IsString()
  @IsNotEmpty()
  orderId!: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;

  @Type(() => Number)
  @IsDecimal()
  @Min(0)
  amount!: number;
}

export class ReviewRefundDto {
  @IsEnum(RefundStatus)
  status!: RefundStatus;
}
