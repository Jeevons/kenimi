export type TenantId = string
export type UserId = string
export type PatientId = string
export type ExerciseId = string
export type SessionId = string

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'past_due' | 'tester'
export type SessionStatus = 'draft' | 'completed' | 'archived'
export type TestMode = 'single' | 'multiple'
export type UserRole = 'owner' | 'member' | 'admin'
