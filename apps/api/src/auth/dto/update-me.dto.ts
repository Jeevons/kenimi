import { IsOptional, IsString, MaxLength, IsNumber, Min, Max, IsIn, ValidateNested } from 'class-validator'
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
  @IsString()
  @MaxLength(20)
  rppsNumber?: string | null

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdatePreferencesDto)
  preferences?: UpdatePreferencesDto
}
