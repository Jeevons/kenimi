import { pgTable, uuid, varchar, text, boolean, date, timestamp, pgEnum, uniqueIndex, index } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { tenants } from './tenants'
import { users } from './users'

export const genderEnum = pgEnum('gender', ['male', 'female', 'other', 'not_specified'])

export const patients = pgTable('patients', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id),
  createdByUserId: uuid('created_by_user_id').notNull().references(() => users.id),
  assignedToUserId: uuid('assigned_to_user_id').references(() => users.id),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  dateOfBirth: date('date_of_birth'),
  gender: genderEnum('gender'),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 30 }),
  pathology: text('pathology'),
  notes: text('notes'),
  isArchived: boolean('is_archived').notNull().default(false),
  portalAccessEnabled: boolean('portal_access_enabled').notNull().default(false),
  portalToken: varchar('portal_token', { length: 255 }).unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ([
  // Contrainte unique (tenant_id, email) seulement si email non null (AC4)
  uniqueIndex('patients_tenant_email_unique')
    .on(table.tenantId, table.email)
    .where(sql`${table.email} IS NOT NULL`),
  // Index pour la recherche par nom dans un tenant
  index('patients_tenant_name_idx')
    .on(table.tenantId, table.lastName, table.firstName),
]))

export type Patient = typeof patients.$inferSelect
export type NewPatient = typeof patients.$inferInsert
