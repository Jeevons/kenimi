import {
  IsUUID,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  ArrayMaxSize,
  IsNumber,
  Min,
  Max,
  IsInt,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateSessionEntryDto {
  @IsInt()
  @Min(1)
  orderIndex!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.5)
  @Max(999.99)
  load!: number;

  @IsInt()
  @Min(1)
  @Max(100)
  reps!: number;

  @IsOptional()
  @IsEnum(["light", "heavy"])
  loadType?: "light" | "heavy";

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CreateSessionDto {
  @IsUUID()
  patientId!: string;

  @IsUUID()
  exerciseId!: string;

  @IsEnum(["single", "multiple"])
  mode!: "single" | "multiple";

  @IsDateString()
  sessionDate!: string;

  @IsBoolean()
  amplitudeConfirmed!: boolean;

  @IsBoolean()
  tempoConfirmed!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateSessionEntryDto)
  entries!: CreateSessionEntryDto[];
}
