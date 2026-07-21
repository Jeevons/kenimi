import { pgTable, uuid, boolean, date, text, timestamp, pgEnum, index } from 'drizzle-orm/pg-core'
import { tenants } from './tenants'
import { users } from './users'
import { patients } from './patients'
import { exercises } from './exercises'

export const testModeEnum = pgEnum('test_mode', ['single', 'multiple'])
export const sessionStatusEnum = pgEnum('session_status', ['draft', 'completed', 'archived'])

export const testSessions = pgTable('test_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id),
  userId: uuid('user_id').notNull().references(() => users.id),
  patientId: uuid('patient_id').notNull().references(() => patients.id),
  exerciseId: uuid('exercise_id').notNull().references(() => exercises.id),
  mode: testModeEnum('mode').notNull(),
  sessionDate: date('session_date').notNull(),
  amplitudeConfirmed: boolean('amplitude_confirmed').notNull().default(false),
  tempoConfirmed: boolean('tempo_confirmed').notNull().default(false),
  notes: text('notes'),
  status: sessionStatusEnum('status').notNull().default('draft'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ([
  // Index pour l'historique par patient/exercice
  index('test_sessions_patient_exercise_idx')
    .on(table.tenantId, table.patientId, table.exerciseId, table.sessionDate),
]))

export type TestSession = typeof testSessions.$inferSelect
export type NewTestSession = typeof testSessions.$inferInsert
