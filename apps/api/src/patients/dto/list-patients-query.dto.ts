import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";

const ARCHIVE = ["active", "archived", "all"] as const;
const SORT_BY = ["lastName"] as const;
const SORT_ORDER = ["asc", "desc"] as const;

export class ListPatientsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  /** Alias de `limit` (spec §6.2). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @IsIn([...ARCHIVE])
  archive?: (typeof ARCHIVE)[number] = "active";

  @IsOptional()
  @IsUUID()
  assignedToUserId?: string;

  @IsOptional()
  @IsIn([...SORT_BY])
  sortBy?: (typeof SORT_BY)[number] = "lastName";

  @IsOptional()
  @IsIn([...SORT_ORDER])
  sortOrder?: (typeof SORT_ORDER)[number] = "asc";
}

/** Résout limit effective (pageSize prime sur limit). */
export function resolveListLimit(query: ListPatientsQueryDto): number {
  const raw = query.pageSize ?? query.limit ?? 20;
  return Math.min(100, Math.max(1, raw));
}
