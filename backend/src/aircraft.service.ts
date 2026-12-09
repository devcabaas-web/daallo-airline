import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { CreateAircraftDto, UpdateAircraftDto } from './operations.dto';

@Injectable()
export class AircraftService {
  constructor(private readonly db: DatabaseService) {}

  async list() {
    const result = await this.db.query(
      `SELECT id, registration, model, seat_capacity AS "seatCapacity", maintenance_status AS "maintenanceStatus", is_active AS "isActive"
       FROM aircraft ORDER BY registration`,
    );
    return result.rows;
  }

  async create(dto: CreateAircraftDto) {
    const result = await this.db.query(
      `INSERT INTO aircraft (registration, model, seat_capacity, maintenance_status)
       VALUES ($1, $2, $3, $4)
       RETURNING id, registration, model, seat_capacity AS "seatCapacity", maintenance_status AS "maintenanceStatus", is_active AS "isActive"`,
      [dto.registration.toUpperCase(), dto.model.trim(), dto.seatCapacity, dto.maintenanceStatus ?? 'available'],
    );
    return result.rows[0];
  }

  async update(id: string, dto: UpdateAircraftDto) {
    const result = await this.db.query(
      `UPDATE aircraft SET
         model = COALESCE($2, model),
         seat_capacity = COALESCE($3, seat_capacity),
         maintenance_status = COALESCE($4, maintenance_status),
         is_active = COALESCE($5, is_active)
       WHERE id = $1
       RETURNING id, registration, model, seat_capacity AS "seatCapacity", maintenance_status AS "maintenanceStatus", is_active AS "isActive"`,
      [id, dto.model?.trim() ?? null, dto.seatCapacity ?? null, dto.maintenanceStatus ?? null, dto.isActive ?? null],
    );
    if (!result.rows[0]) throw new NotFoundException('Aircraft not found');
    return result.rows[0];
  }
}
