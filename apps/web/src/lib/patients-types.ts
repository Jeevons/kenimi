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

export interface PatientsListResponse {
  data: PatientListItem[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}
