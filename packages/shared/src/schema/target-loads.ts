import { pgTable, uuid, integer, numeric, timestamp } from 'drizzle-orm/pg-core'
import { calculationResults } from './calculation-results'

export const targetLoads = pgTable('target_loads', {
  id: uuid('id').primaryKey().defaultRandom(),
  calculationResultId: uuid('calculation_result_id').notNull().references(() => calculationResults.id, { onDelete: 'cascade' }),
  targetReps: integer('target_reps').notNull(),
  rer: integer('rer').notNull(),
  effectiveReps: integer('effective_reps').notNull(),
  percentOneRM: numeric('percent_one_rm', { precision: 5, scale: 2 }),
  targetLoad: numeric('target_load', { precision: 6, scale: 2 }).notNull(),
  targetLoadRounded: numeric('target_load_rounded', { precision: 6, scale: 2 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export type TargetLoad = typeof targetLoads.$inferSelect
export type NewTargetLoad = typeof targetLoads.$inferInsert
