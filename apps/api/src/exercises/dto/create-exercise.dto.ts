import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  IsEnum,
} from "class-validator";

export enum ExerciseCategory {
  LOWER_BODY = "lower_body",
  UPPER_BODY = "upper_body",
  CORE = "core",
  FULL_BODY = "full_body",
  OTHER = "other",
}

export class CreateExerciseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsEnum(ExerciseCategory)
  category?: ExerciseCategory;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  muscleGroups?: string;
}
