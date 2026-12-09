import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permissions, Roles } from './auth-access.decorator';
import { AircraftService } from './aircraft.service';
import { FlightService } from './flight.service';
import { CreateAircraftDto, CreateFlightDto, FlightSearchDto, UpdateAircraftDto, UpdateFlightStatusDto } from './operations.dto';

@Controller('aircraft')
export class AircraftController {
  constructor(private readonly aircraft: AircraftService) {}

  @Get()
  @Permissions('aircraft:manage')
  list() { return this.aircraft.list(); }

  @Post()
  @Roles('super_admin', 'airline_admin', 'operations_manager')
  @Permissions('aircraft:manage')
  create(@Body() dto: CreateAircraftDto) { return this.aircraft.create(dto); }

  @Patch(':id')
  @Roles('super_admin', 'airline_admin', 'operations_manager')
  @Permissions('aircraft:manage')
  update(@Param('id') id: string, @Body() dto: UpdateAircraftDto) { return this.aircraft.update(id, dto); }
}

@Controller('flights')
export class FlightController {
  constructor(private readonly flights: FlightService) {}

  @Get()
  @Permissions('flights:read')
  search(@Query() query: FlightSearchDto) { return this.flights.search(query); }

  @Post()
  @Roles('super_admin', 'airline_admin', 'operations_manager', 'flight_manager')
  @Permissions('flights:manage')
  create(@Body() dto: CreateFlightDto) { return this.flights.create(dto); }

  @Patch(':id/status')
  @Roles('super_admin', 'airline_admin', 'operations_manager', 'flight_manager')
  @Permissions('flights:manage')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateFlightStatusDto) { return this.flights.updateStatus(id, dto); }
}
