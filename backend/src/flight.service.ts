import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { CreateFlightDto, FlightSearchDto, UpdateFlightStatusDto } from './operations.dto';

@Injectable()
export class FlightService {
  constructor(private readonly db: DatabaseService) {}

  async search(query: FlightSearchDto) {
    const values: unknown[] = [];
    const conditions: string[] = ['f.departure_at >= now()'];
    const add = (condition: string, value: unknown) => {
      values.push(value);
      conditions.push(condition.replace('$VALUE', `$${values.length}`));
    };
    if (query.originIata) add('oa.iata_code = $VALUE', query.originIata.toUpperCase());
    if (query.destinationIata) add('da.iata_code = $VALUE', query.destinationIata.toUpperCase());
    if (query.from) add('f.departure_at >= $VALUE::timestamptz', query.from);
    if (query.to) add('f.departure_at <= $VALUE::timestamptz', query.to);
    if (query.status) add('f.status = $VALUE', query.status);
    const result = await this.db.query(
      `SELECT f.id, f.flight_number AS "flightNumber", oa.iata_code AS "originIata", da.iata_code AS "destinationIata",
              f.departure_at AS "departureAt", f.arrival_at AS "arrivalAt", f.status,
              a.registration AS "aircraftRegistration", a.model AS "aircraftModel"
       FROM flights f
       JOIN airports oa ON oa.id = f.origin_airport_id
       JOIN airports da ON da.id = f.destination_airport_id
       LEFT JOIN aircraft a ON a.id = f.aircraft_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY f.departure_at ASC`,
      values,
    );
    return result.rows;
  }

  async create(dto: CreateFlightDto) {
    if (dto.originIata.toUpperCase() === dto.destinationIata.toUpperCase()) {
      throw new BadRequestException('Origin and destination airports must be different');
    }
    const airportResult = await this.db.query<{ origin_id: string; destination_id: string }>(
      `SELECT oa.id AS origin_id, da.id AS destination_id FROM airports oa CROSS JOIN airports da
       WHERE oa.iata_code = $1 AND da.iata_code = $2 AND oa.is_active = TRUE AND da.is_active = TRUE`,
      [dto.originIata.toUpperCase(), dto.destinationIata.toUpperCase()],
    );
    const airports = airportResult.rows[0];
    if (!airports) throw new BadRequestException('Origin or destination airport is not configured');
    if (new Date(dto.arrivalAt) <= new Date(dto.departureAt)) throw new BadRequestException('Arrival must be after departure');
    if (dto.aircraftId) {
      const aircraft = await this.db.query<{ id: string }>('SELECT id FROM aircraft WHERE id = $1 AND is_active = TRUE AND maintenance_status = \'available\'', [dto.aircraftId]);
      if (!aircraft.rows[0]) throw new BadRequestException('Aircraft is unavailable or not configured');
    }
    const result = await this.db.query(
      `INSERT INTO flights (flight_number, origin_airport_id, destination_airport_id, aircraft_id, departure_at, arrival_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, flight_number AS "flightNumber", departure_at AS "departureAt", arrival_at AS "arrivalAt", status`,
      [dto.flightNumber.toUpperCase(), airports.origin_id, airports.destination_id, dto.aircraftId ?? null, dto.departureAt, dto.arrivalAt],
    );
    return result.rows[0];
  }

  async updateStatus(id: string, dto: UpdateFlightStatusDto) {
    const result = await this.db.query(
      `UPDATE flights SET status = $2 WHERE id = $1
       RETURNING id, flight_number AS "flightNumber", status, departure_at AS "departureAt", arrival_at AS "arrivalAt"`,
      [id, dto.status],
    );
    if (!result.rows[0]) throw new NotFoundException('Flight not found');
    return result.rows[0];
  }
}
