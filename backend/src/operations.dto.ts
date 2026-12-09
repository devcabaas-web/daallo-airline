import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Length, Max, Min, Matches } from 'class-validator';

const flightStatuses = ['scheduled', 'boarding', 'departed', 'arrived', 'delayed', 'cancelled'] as const;

export class CreateAircraftDto {
  @IsString()
  @Length(2, 32)
  @Matches(/^[A-Z0-9-]+$/)
  registration!: string;

  @IsString()
  @Length(2, 80)
  model!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  seatCapacity!: number;

  @IsOptional()
  @IsIn(['available', 'maintenance', 'grounded'])
  maintenanceStatus?: string;
}

export class UpdateAircraftDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  model?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  seatCapacity?: number;

  @IsOptional()
  @IsIn(['available', 'maintenance', 'grounded'])
  maintenanceStatus?: string;

  @IsOptional()
  isActive?: boolean;
}

export class CreateFlightDto {
  @IsString()
  @Length(3, 20)
  @Matches(/^[A-Z0-9-]+$/)
  flightNumber!: string;

  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  originIata!: string;

  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  destinationIata!: string;

  @IsOptional()
  @IsString()
  aircraftId?: string;

  @IsDateString()
  departureAt!: string;

  @IsDateString()
  arrivalAt!: string;
}

export class UpdateFlightStatusDto {
  @IsIn(flightStatuses)
  status!: (typeof flightStatuses)[number];
}

export class FlightSearchDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  originIata?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  destinationIata?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @IsIn(flightStatuses)
  status?: (typeof flightStatuses)[number];
}
