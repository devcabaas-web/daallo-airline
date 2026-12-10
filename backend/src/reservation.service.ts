import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuthUser } from './auth.service';
import { DatabaseService } from './database.service';
import { CreateFareDto, CreateReservationDto, CreateSeatDto } from './reservation.dto';

@Injectable()
export class ReservationService {
  constructor(private readonly db: DatabaseService) {}

  async addSeat(aircraftId: string, dto: CreateSeatDto) {
    const result = await this.db.query(
      `INSERT INTO aircraft_seats (aircraft_id, seat_number, cabin_class)
       VALUES ($1, $2, $3)
       RETURNING id, aircraft_id AS "aircraftId", seat_number AS "seatNumber", cabin_class AS "cabinClass", is_active AS "isActive"`,
      [aircraftId, dto.seatNumber.toUpperCase(), dto.cabinClass],
    );
    return result.rows[0];
  }

  async addFare(flightId: string, dto: CreateFareDto) {
    const result = await this.db.query(
      `INSERT INTO flight_fares (flight_id, cabin_class, amount, currency)
       VALUES ($1, $2, $3 / 100.0, $4)
       RETURNING id, flight_id AS "flightId", cabin_class AS "cabinClass", amount, currency, is_active AS "isActive"`,
      [flightId, dto.cabinClass, dto.amountMinor, dto.currency.toUpperCase()],
    );
    return result.rows[0];
  }

  async listAvailableSeats(flightId: string) {
    const result = await this.db.query(
      `SELECT s.seat_number AS "seatNumber", s.cabin_class AS "cabinClass"
       FROM flights f JOIN aircraft_seats s ON s.aircraft_id = f.aircraft_id
       WHERE f.id = $1 AND s.is_active = TRUE
         AND NOT EXISTS (
           SELECT 1 FROM seat_assignments sa JOIN reservations r ON r.id = sa.reservation_id
           WHERE sa.flight_id = f.id AND sa.seat_number = s.seat_number AND r.status IN ('pending', 'confirmed')
         )
       ORDER BY s.seat_number`,
      [flightId],
    );
    return result.rows;
  }

  async create(user: AuthUser, dto: CreateReservationDto) {
    const uniqueSeats = [...new Set(dto.seatNumbers.map((seat) => seat.toUpperCase()))];
    if (uniqueSeats.length !== dto.seatNumbers.length || uniqueSeats.length !== dto.passengers.length) {
      throw new BadRequestException('Each passenger must have exactly one unique seat');
    }

    try {
      return await this.db.withTransaction(async (client) => {
      const flightResult = await client.query<{ aircraft_id: string; status: string }>(
        `SELECT aircraft_id, status FROM flights WHERE id = $1 FOR UPDATE`,
        [dto.flightId],
      );
      const flight = flightResult.rows[0];
      if (!flight) throw new NotFoundException('Flight not found');
      if (!['scheduled', 'boarding'].includes(flight.status)) throw new BadRequestException('Flight is not open for reservations');
      if (!flight.aircraft_id) throw new BadRequestException('Flight has no assigned aircraft');

      const fareResult = await client.query<{ amount: string; currency: string }>(
        `SELECT amount, currency FROM flight_fares WHERE flight_id = $1 AND cabin_class = $2 AND is_active = TRUE`,
        [dto.flightId, dto.cabinClass],
      );
      const fare = fareResult.rows[0];
      if (!fare) throw new BadRequestException('No active fare is configured for this flight and cabin class');

      const seatsResult = await client.query<{ seat_number: string }>(
        `SELECT seat_number FROM aircraft_seats WHERE aircraft_id = $1 AND seat_number = ANY($2::text[]) AND cabin_class = $3 AND is_active = TRUE FOR UPDATE`,
        [flight.aircraft_id, uniqueSeats, dto.cabinClass],
      );
      if (seatsResult.rows.length !== uniqueSeats.length) throw new BadRequestException('One or more requested seats are not available for this aircraft or cabin');

      const occupied = await client.query<{ seat_number: string }>(
        `SELECT sa.seat_number FROM seat_assignments sa JOIN reservations r ON r.id = sa.reservation_id
         WHERE sa.flight_id = $1 AND sa.seat_number = ANY($2::text[]) AND r.status IN ('pending', 'confirmed') FOR UPDATE OF sa`,
        [dto.flightId, uniqueSeats],
      );
      if (occupied.rows.length) throw new BadRequestException(`Seat ${occupied.rows[0].seat_number} is already reserved`);

      const reference = `DA${randomBytes(5).toString('hex').toUpperCase()}`;
      const reservationResult = await client.query<{ id: string; booking_reference: string; amount: string; currency: string }>(
        `INSERT INTO reservations (booking_reference, user_id, flight_id, status, currency, total_amount)
         VALUES ($1, $2, $3, 'pending', $4, $5::numeric * $6::integer)
         RETURNING id, booking_reference, total_amount AS amount, currency`,
        [reference, user.id, dto.flightId, fare.currency, fare.amount, dto.passengers.length],
      );
      const reservation = reservationResult.rows[0];

      for (const passenger of dto.passengers) {
        await client.query(
          `INSERT INTO reservation_passengers (reservation_id, given_name, family_name, date_of_birth, document_number)
           VALUES ($1, $2, $3, $4, $5)`,
          [reservation.id, passenger.givenName.trim(), passenger.familyName.trim(), passenger.dateOfBirth ?? null, passenger.documentNumber ?? null],
        );
      }
      for (const seat of uniqueSeats) {
        await client.query('INSERT INTO seat_assignments (flight_id, reservation_id, seat_number) VALUES ($1, $2, $3)', [dto.flightId, reservation.id, seat]);
      }
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata) VALUES ($1, 'reservation.created', 'reservation', $2, $3::jsonb)`,
        [user.id, reservation.id, JSON.stringify({ flightId: dto.flightId, seats: uniqueSeats })],
      );
        return { id: reservation.id, bookingReference: reservation.booking_reference, amount: reservation.amount, currency: reservation.currency, status: 'pending', seats: uniqueSeats };
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new BadRequestException('One or more requested seats are already reserved');
      throw error;
    }
  }

  async listMine(user: AuthUser) {
    const result = await this.db.query(
      `SELECT id, booking_reference AS "bookingReference", flight_id AS "flightId", status, currency, total_amount AS amount, created_at AS "createdAt"
       FROM reservations WHERE user_id = $1 ORDER BY created_at DESC`,
      [user.id],
    );
    return result.rows;
  }

  async getOne(user: AuthUser, id: string) {
    const result = await this.db.query(
      `SELECT id, booking_reference AS "bookingReference", user_id AS "userId", flight_id AS "flightId", status, currency, total_amount AS amount, created_at AS "createdAt"
       FROM reservations WHERE id = $1`,
      [id],
    );
    const reservation = result.rows[0] as { userId?: string } | undefined;
    if (!reservation) throw new NotFoundException('Reservation not found');
    if (reservation.userId !== user.id && !user.roles.some((role) => ['super_admin', 'airline_admin', 'reservation_agent'].includes(role))) {
      throw new ForbiddenException('You cannot access this reservation');
    }
    return reservation;
  }

  async cancel(user: AuthUser, id: string) {
    return this.db.withTransaction(async (client) => {
      const result = await client.query<{ user_id: string; status: string }>('SELECT user_id, status FROM reservations WHERE id = $1 FOR UPDATE', [id]);
      const reservation = result.rows[0];
      if (!reservation) throw new NotFoundException('Reservation not found');
      if (reservation.user_id !== user.id && !user.roles.some((role) => ['super_admin', 'airline_admin', 'reservation_agent'].includes(role))) {
        throw new ForbiddenException('You cannot cancel this reservation');
      }
      if (['cancelled', 'refunded'].includes(reservation.status)) throw new BadRequestException('Reservation is already closed');
      await client.query('DELETE FROM seat_assignments WHERE reservation_id = $1', [id]);
      const updated = await client.query(
        `UPDATE reservations SET status = 'cancelled', updated_at = now() WHERE id = $1 RETURNING id, booking_reference AS "bookingReference", status`,
        [id],
      );
      await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id) VALUES ($1, 'reservation.cancelled', 'reservation', $2)`, [user.id, id]);
      return updated.rows[0];
    });
  }
}
