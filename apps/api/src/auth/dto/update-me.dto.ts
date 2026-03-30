import { IsOptional, IsString, MaxLength, IsNumber, Min, Max, IsIn, ValidateNested, ValidateIf, Matches } from 'class-validator'
import { Type } from 'class-transformer'

export class UpdatePreferencesDto {
  @IsOptional()
  @IsIn([0.25, 0.5, 1.0, 2.5])
  roundingStep?: 0.25 | 0.5 | 1.0 | 2.5

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  defaultRER?: number

  @IsOptional()
  @IsIn(['kg'])
  weightUnit?: 'kg'
}

export class UpdateMeDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(20)
  @Matches(/^\d{11}$/, { message: 'Le numéro RPPS doit contenir exactement 11 chiffres' })
  rppsNumber?: string | null

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdatePreferencesDto)
  preferences?: UpdatePreferencesDto
}
