export type ExerciseCategory =
  | 'lower_body'
  | 'upper_body'
  | 'core'
  | 'full_body'
  | 'other'

export const EXERCISE_CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  lower_body: 'Membre inférieur',
  upper_body: 'Membre supérieur',
  core: 'Gainage / Tronc',
  full_body: 'Corps entier',
  other: 'Autre',
}

export const EXERCISE_CATEGORY_COLORS: Record<ExerciseCategory, string> = {
  lower_body: 'text-blue-600 bg-blue-50',
  upper_body: 'text-violet-600 bg-violet-50',
  core: 'text-amber-600 bg-amber-50',
  full_body: 'text-green-600 bg-green-50',
  other: 'text-gray-600 bg-gray-100',
}

export interface ExerciseDto {
  id: string
  name: string
  description: string | null
  muscleGroups: string | null
  category: ExerciseCategory | null
  isGlobal: boolean
  isActive: boolean
  tenantId: string | null
  createdByUserId: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface ExercisesListResponse {
  globals: ExerciseDto[]
  custom: ExerciseDto[]
}

export interface CreateExercisePayload {
  name: string
  description?: string
  category?: ExerciseCategory
  muscleGroups?: string
}

export type UpdateExercisePayload = Partial<CreateExercisePayload>
