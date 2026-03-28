import { pgTable, uuid, integer, numeric, varchar, timestamp, pgEnum, unique, check } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { testSessions } from './test-sessions'

export const loadTypeEnum = pgEnum('load_type', ['light', 'heavy'])

export const testEntries = pgTable('test_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  testSessionId: uuid('test_session_id').notNull().references(() => testSessions.id, { onDelete: 'cascade' }),
  orderIndex: integer('order_index').notNull(),
  load: numeric('load', { precision: 6, scale: 2 }).notNull(),
  reps: integer('reps').notNull(),
  loadType: loadTypeEnum('load_type').notNull().default('light'),
  notes: varchar('notes', { length: 500 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ([
  unique('test_entries_session_order_unique').on(table.testSessionId, table.orderIndex),
  check('positive_test_metrics', sql`${table.load} >= 0 AND ${table.reps} >= 0`),
]))

export type TestEntry = typeof testEntries.$inferSelect
export type NewTestEntry = typeof testEntries.$inferInsert
