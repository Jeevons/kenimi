import { pgTable, uuid, varchar, numeric, check } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { calculationResults } from './calculation-results'

export const trainingZones = pgTable('training_zones', {
  id: uuid('id').primaryKey().defaultRandom(),
  calculationResultId: uuid('calculation_result_id').notNull().references(() => calculationResults.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  minPercentOneRM: numeric('min_percent_one_rm', { precision: 5, scale: 2 }),
  maxPercentOneRM: numeric('max_percent_one_rm', { precision: 5, scale: 2 }),
  minLoad: numeric('min_load', { precision: 6, scale: 2 }).notNull(),
  maxLoad: numeric('max_load', { precision: 6, scale: 2 }),
  reference: varchar('reference', { length: 255 }),
}, (table) => ([
  check('logical_zone_boundaries', sql`${table.minLoad} <= ${table.maxLoad}`),
]))

// Renommé TrainingZoneRecord pour éviter le conflit avec l'interface TrainingZone de calculations.ts (Story 1.1)
// Story 1.5 aligne l'interface TrainingZone (maxLoad: number | null) — compatible avec ce schéma nullable
export type TrainingZoneRecord = typeof trainingZones.$inferSelect
export type NewTrainingZone = typeof trainingZones.$inferInsert
