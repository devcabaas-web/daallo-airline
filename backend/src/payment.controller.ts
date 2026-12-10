import { Body, Controller, Headers, Param, Post, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { Permissions } from './auth-access.decorator';
import { Public } from './auth-public.decorator';
import { AuthUser } from './auth.service';
import { CreatePaymentIntentDto, PaymentWebhookDto } from './payment.dto';
import { PaymentService } from './payment.service';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller()
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @Post('reservations/:reservationId/payments')
  @Permissions('reservations:write')
  createIntent(@Req() request: AuthenticatedRequest, @Param('reservationId') reservationId: string, @Headers('idempotency-key') idempotencyKey: string | undefined, @Body() dto: CreatePaymentIntentDto) {
    return this.payments.createIntent(request.user, reservationId, dto, idempotencyKey);
  }

  @Post('payments/webhooks/:provider')
  @Public()
  handleWebhook(@Param('provider') provider: string, @Headers('x-daallo-payment-signature') signature: string | undefined, @Body() dto: PaymentWebhookDto) {
    return this.payments.handleWebhook(provider, dto, signature);
  }

  @Get('reservations/:reservationId/tickets')
  @Permissions('tickets:read')
  listTickets(@Req() request: AuthenticatedRequest, @Param('reservationId') reservationId: string) {
    return this.payments.listTickets(request.user, reservationId);
  }
}
