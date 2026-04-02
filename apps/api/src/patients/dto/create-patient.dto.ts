import { Transform } from "class-transformer";
import {
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from "class-validator";

const GENDERS = ["male", "female", "other", "not_specified"] as const;

export class CreatePatientDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName!: string;

  @IsOptional()
  @IsDateString()
  @MaxLength(10)
  dateOfBirth?: string;

  @IsOptional()
  @IsIn([...GENDERS])
  gender?: (typeof GENDERS)[number];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "" || value === null ? undefined : value,
  )
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "" || value === null ? undefined : value,
  )
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "" || value === null ? undefined : value,
  )
  @IsString()
  pathology?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "" || value === null ? undefined : value,
  )
  @IsString()
  notes?: string;

  @IsOptional()
  @IsUUID()
  assignedToUserId?: string;
}
