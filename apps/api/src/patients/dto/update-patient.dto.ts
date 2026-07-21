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

/**
 * Mise à jour partielle (PUT sémantique patch) :
 * - `undefined` / champ absent  → ne pas modifier
 * - `null` (email, phone, pathology, notes) → effacer la valeur en base
 * - valeur présente               → mettre à jour
 */
export class UpdatePatientDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName?: string;

  /** `null` est rejeté (ne pas effacer la date de naissance via null). */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === null ? undefined : value,
  )
  @IsDateString()
  @MaxLength(10)
  dateOfBirth?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "" || value === null ? undefined : value,
  )
  @IsIn([...GENDERS])
  gender?: (typeof GENDERS)[number];

  /** `null` = effacer l'email. `""` est converti en `null`. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === "" ? null : value))
  @IsEmail()
  @MaxLength(255)
  email?: string | null;

  /** `null` = effacer le téléphone. `""` est converti en `null`. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === "" ? null : value))
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  /** `null` = effacer la pathologie. `""` est converti en `null`. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === "" ? null : value))
  @IsString()
  @MaxLength(500)
  pathology?: string | null;

  /** `null` = effacer les notes. `""` est converti en `null`. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === "" ? null : value))
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === "" || value === null ? undefined : value,
  )
  @IsUUID()
  assignedToUserId?: string;
}
