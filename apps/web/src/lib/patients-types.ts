export type PatientGender =
  | 'male'
  | 'female'
  | 'other'
  | 'not_specified'
  | null

export interface PatientListItem {
  id: string
  firstName: string
  lastName: string
  dateOfBirth: string | null
  pathology: string | null
  isArchived: boolean
  assignedToUserId: string | null
  lastSessionDate: string | null
  lastSessionExercise: string | null
  totalSessions: number
}

/** Détail fiche patient (GET /patients/:id) — dates ISO en JSON. */
export interface PatientDetail extends PatientListItem {
  email: string | null
  phone: string | null
  notes: string | null
  gender: PatientGender
  createdAt: string
}

export interface PatientsListResponse {
  data: PatientListItem[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ExerciseSessionRow {
  sessionId: string
  sessionDate: string
  mode: 'single' | 'multiple'
  oneRM: string
  oneRMRounded: string
  variationKg: number | null
  variationPct: number | null
}

export interface ExerciseHistoryGroup {
  exerciseId: string
  exerciseName: string
  sessionCount: number
  sessions: ExerciseSessionRow[]
}
