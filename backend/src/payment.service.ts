import { BadRequestException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { AuthUser } from './auth.service';
import { DatabaseService } from './database.service';
import { CreatePaymentIntentDto, PaymentWebhookDto } from './payment.dto';

@Injectable()
export class PaymentService {
  constructor(private readonly db: DatabaseService) {}

  private canManage(user: AuthUser): boolean {
    return user.roles.some((role) => ['super_admin', 'airline_admin', 'finance_manager', 'reservation_agent'].includes(role));
  }

  async createIntent(user: AuthUser, reservationId: string, dto: CreatePaymentIntentDto, idempotencyKey: string | undefined) {
    if (!idempotencyKey?.trim()) throw new BadRequestException('Idempotency-Key header is required');
    const existing = await this.db.query(
      `SELECT p.id, p.reservation_id AS "reservationId", p.provider, p.amount, p.currency, p.status, p.provider_reference AS "providerReference"
       FROM payments p WHERE p.idempotency_key = $1`,
      [idempotencyKey.trim()],
    );
    if (existing.rows[0]) {
      if (existing.rows[0].reservationId !== reservationId) throw new BadRequestException('Idempotency-Key is already associated with another reservation');
      return existing.rows[0];
    }

    const reservationResult = await this.db.query<{ user_id: string; status: string; amount: string; currency: string }>(
      'SELECT user_id, status, total_amount AS amount, currency FROM reservations WHERE id = $1',
      [reservationId],
    );
    const reservation = reservationResult.rows[0];
    if (!reservation) throw new NotFoundException('Reservation not found');
    if (reservation.user_id !== user.id && !this.canManage(user)) throw new ForbiddenException('You cannot pay for this reservation');
    if (reservation.status !== 'pending') throw new BadRequestException('Only pending reservations can receive a payment intent');

    try {
      const result = await this.db.query(
        `INSERT INTO payments (reservation_id, provider, amount, currency, status, idempotency_key)
         VALUES ($1, $2, $3, $4, 'pending', $5)
         RETURNING id, reservation_id AS "reservationId", provider, amount, currency, status, provider_reference AS "providerReference"`,
        [reservationId, dto.provider.trim().toLowerCase(), reservation.amount, reservation.currency, idempotencyKey.trim()],
      );
      return result.rows[0];
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        const retry = await this.db.query('SELECT id, reservation_id AS "reservationId", provider, amount, currency, status, provider_reference AS "providerReference" FROM payments WHERE idempotency_key = $1', [idempotencyKey.trim()]);
        return retry.rows[0];
      }
      throw error;
    }
  }

  private verifySignature(payload: PaymentWebhookDto, signature: string | undefined): void {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret) throw new ServiceUnavailableException('Payment webhook secret is not configured');
    if (!signature) throw new ForbiddenException('Payment webhook signature is required');
    const canonical = [payload.eventId, payload.paymentId, payload.status, payload.providerReference, payload.amountMinor, payload.currency.toUpperCase()].join('.');
    const expected = createHmac('sha256', secret).update(canonical).digest('hex');
    const provided = signature.trim().toLowerCase();
    if (provided.length !== expected.length || !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) {
      throw new ForbiddenException('Invalid payment webhook signature');
    }
  }

  async handleWebhook(provider: string, dto: PaymentWebhookDto, signature: string | undefined) {
    this.verifySignature(dto, signature);
    return this.db.withTransaction(async (client) => {
      const event = await client.query<{ id: string }>(
        `INSERT INTO payment_events (provider, event_id, payload) VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (provider, event_id) DO NOTHING RETURNING id`,
        [provider, dto.eventId, JSON.stringify(dto)],
      );
      if (!event.rows[0]) return { duplicate: true, eventId: dto.eventId };

      const paymentResult = await client.query<{ id: string; reservation_id: string; amount: string; currency: string; status: string }>(
        'SELECT id, reservation_id, amount, currency, status FROM payments WHERE id = $1 FOR UPDATE',
        [dto.paymentId],
      );
      const payment = paymentResult.rows[0];
      if (!payment) throw new NotFoundException('Payment not found');
      if (Math.round(Number(payment.amount) * 100) !== dto.amountMinor || payment.currency !== dto.currency.toUpperCase()) {
        throw new BadRequestException('Payment webhook amount or currency does not match the payment intent');
      }
      if (payment.status === 'refunded' && dto.status !== 'refunded') {
        throw new BadRequestException('Payment cannot move from a final state');
      }

      await client.query(
        `UPDATE payments SET provider_reference = $1, status = $2 WHERE id = $3`,
        [dto.providerReference, dto.status, dto.paymentId],
      );
      if (dto.status === 'captured') {
        await client.query(`UPDATE reservations SET status = 'confirmed', updated_at = now() WHERE id = $1 AND status = 'pending'`, [payment.reservation_id]);
        await client.query(
          `INSERT INTO tickets (reservation_id, ticket_number, issued_at)
           VALUES ($1, $2, now()) ON CONFLICT (reservation_id) DO NOTHING`,
          [payment.reservation_id, `DA-TKT-${randomBytes(6).toString('hex').toUpperCase()}`],
        );
      }
      if (dto.status === 'refunded') {
        await client.query(`UPDATE reservations SET status = 'refunded', updated_at = now() WHERE id = $1`, [payment.reservation_id]);
      }
      return { duplicate: false, eventId: dto.eventId, paymentId: dto.paymentId, status: dto.status, reservationId: payment.reservation_id };
    });
  }

  async listTickets(user: AuthUser, reservationId: string) {
    const reservation = await this.db.query<{ user_id: string }>('SELECT user_id FROM reservations WHERE id = $1', [reservationId]);
    if (!reservation.rows[0]) throw new NotFoundException('Reservation not found');
    if (reservation.rows[0].user_id !== user.id && !this.canManage(user)) throw new ForbiddenException('You cannot access these tickets');
    const tickets = await this.db.query(
      `SELECT id, reservation_id AS "reservationId", ticket_number AS "ticketNumber", issued_at AS "issuedAt", checked_in_at AS "checkedInAt"
       FROM tickets WHERE reservation_id = $1 ORDER BY issued_at`,
      [reservationId],
    );
    return tickets.rows;
  }
}
