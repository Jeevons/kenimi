import {
  IsString,
  MaxLength,
  IsOptional,
  IsEnum,
} from 'class-validator'
import { ExerciseCategory } from './create-exercise.dto'

export class UpdateExerciseDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string

  @IsOptional()
  @IsString()
  description?: string

  @IsOptional()
  @IsEnum(ExerciseCategory)
  category?: ExerciseCategory

  @IsOptional()
  @IsString()
  @MaxLength(500)
  muscleGroups?: string
}
