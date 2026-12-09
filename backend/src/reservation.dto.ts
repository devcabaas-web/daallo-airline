import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, Length, Max, Min, Matches, ValidateNested } from 'class-validator';

const cabinClasses = ['economy', 'premium_economy', 'business', 'first'] as const;

export class CreateSeatDto {
  @IsString()
  @Length(2, 8)
  @Matches(/^[A-Z0-9-]+$/)
  seatNumber!: string;

  @IsIn(cabinClasses)
  cabinClass!: (typeof cabinClasses)[number];
}

export class CreateFareDto {
  @IsIn(cabinClasses)
  cabinClass!: (typeof cabinClasses)[number];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000000)
  amountMinor!: number;

  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  currency!: string;
}

export class PassengerDto {
  @IsString()
  @Length(1, 80)
  givenName!: string;

  @IsString()
  @Length(1, 80)
  familyName!: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @Length(4, 80)
  documentNumber?: string;
}

export class CreateReservationDto {
  @IsString()
  @Length(1, 64)
  flightId!: string;

  @IsIn(cabinClasses)
  cabinClass!: (typeof cabinClasses)[number];

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PassengerDto)
  passengers!: PassengerDto[];

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  seatNumbers!: string[];
}
