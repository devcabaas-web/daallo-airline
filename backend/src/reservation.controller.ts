import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { Permissions, Roles } from './auth-access.decorator';
import { AuthUser } from './auth.service';
import { CreateFareDto, CreateReservationDto, CreateSeatDto } from './reservation.dto';
import { ReservationService } from './reservation.service';
import { Request } from 'express';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller()
export class ReservationController {
  constructor(private readonly reservations: ReservationService) {}

  @Post('aircraft/:aircraftId/seats')
  @Roles('super_admin', 'airline_admin', 'operations_manager')
  @Permissions('aircraft:manage')
  addSeat(@Param('aircraftId') aircraftId: string, @Body() dto: CreateSeatDto) { return this.reservations.addSeat(aircraftId, dto); }

  @Post('flights/:flightId/fares')
  @Roles('super_admin', 'airline_admin', 'operations_manager', 'flight_manager')
  @Permissions('flights:manage')
  addFare(@Param('flightId') flightId: string, @Body() dto: CreateFareDto) { return this.reservations.addFare(flightId, dto); }

  @Get('flights/:flightId/seats')
  @Permissions('flights:read')
  availableSeats(@Param('flightId') flightId: string) { return this.reservations.listAvailableSeats(flightId); }

  @Post('reservations')
  @Permissions('reservations:write')
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateReservationDto) { return this.reservations.create(request.user, dto); }

  @Get('reservations')
  @Permissions('reservations:read')
  list(@Req() request: AuthenticatedRequest) { return this.reservations.listMine(request.user); }

  @Get('reservations/:id')
  @Permissions('reservations:read')
  getOne(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.reservations.getOne(request.user, id); }

  @Patch('reservations/:id/cancel')
  @Permissions('reservations:write')
  cancel(@Req() request: AuthenticatedRequest, @Param('id') id: string) { return this.reservations.cancel(request.user, id); }
}
