import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum PaymentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DECLINED = 'DECLINED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
}

export class CreatePaymentEventDto {
  @IsString()
  @IsNotEmpty()
  paymentId: string;

  @IsString()
  @IsNotEmpty()
  source: string;

  @IsOptional()
  @IsEnum(PaymentStatus)
  fromStatus?: PaymentStatus | null;

  @IsEnum(PaymentStatus)
  toStatus: PaymentStatus;

  @IsOptional()
  @IsString()
  externalId?: string | null;
}
