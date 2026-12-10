import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class CreatePaymentIntentDto {
  @IsString()
  @Length(2, 40)
  provider!: string;
}

export class PaymentWebhookDto {
  @IsString()
  @Length(1, 160)
  eventId!: string;

  @IsString()
  @Length(1, 64)
  paymentId!: string;

  @IsIn(['authorized', 'captured', 'failed', 'refunded'])
  status!: 'authorized' | 'captured' | 'failed' | 'refunded';

  @IsString()
  @Length(1, 160)
  providerReference!: string;

  @IsInt()
  @Min(0)
  @Max(1000000000)
  amountMinor!: number;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  failureReason?: string;
}
