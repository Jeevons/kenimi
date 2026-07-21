import { pgTable, uuid, numeric, varchar, timestamp, check } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { testSessions, testModeEnum } from './test-sessions'

export const calculationResults = pgTable('calculation_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  testSessionId: uuid('test_session_id').notNull().references(() => testSessions.id, { onDelete: 'cascade' }).unique(),
  mode: testModeEnum('mode').notNull(),
  oneRM: numeric('one_rm', { precision: 6, scale: 2 }).notNull(),
  oneRMRounded: numeric('one_rm_rounded', { precision: 6, scale: 2 }).notNull(),
  percentOneRM: numeric('percent_one_rm', { precision: 5, scale: 2 }),
  slope: numeric('slope', { precision: 10, scale: 6 }),
  intercept: numeric('intercept', { precision: 10, scale: 6 }),
  rSquared: numeric('r_squared', { precision: 5, scale: 4 }),
  calculatedAt: timestamp('calculated_at').notNull().defaultNow(),
  // Valeurs valides : 'nuzzo_2024' | 'epley_1985' | 'brzycki_1993' | 'mayhew_1992' (type FormulaId — Story 1.4)
  formulaVersion: varchar('formula_version', { length: 50 }).notNull().default('nuzzo_2024'),
}, (table) => ([
  check('valid_r_squared', sql`${table.rSquared} >= 0 AND ${table.rSquared} <= 1`),
]))

export type CalculationResult = typeof calculationResults.$inferSelect
export type NewCalculationResult = typeof calculationResults.$inferInsert
