import { IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class ApplySellerDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  storeName!: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  phone?: string;
}

export class UpdateSellerProfileDto {
  @IsString()
  @IsOptional()
  @MinLength(3)
  @MaxLength(100)
  storeName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @IsString()
  @IsOptional()
  @IsUrl()
  logoUrl?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  phone?: string;
}

export class SellerReviewDto {
  @IsString()
  @IsNotEmpty()
  status!: 'APPROVED' | 'REJECTED' | 'SUSPENDED';

  @IsString()
  @IsOptional()
  rejectionReason?: string;
}
