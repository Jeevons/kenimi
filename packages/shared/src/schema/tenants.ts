import { pgTable, uuid, varchar, text, boolean, integer, timestamp, pgEnum, check } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'trial', 'active', 'past_due', 'expired', 'tester'
])
// 'expired' et non 'cancelled' — correspond à SubscriptionStatus dans types/index.ts

export const subscriptionPlanEnum = pgEnum('subscription_plan', [
  'solo', 'team', 'enterprise'
])

export const tenants = pgTable('tenants', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 30 }),
  address: text('address'),
  logoUrl: varchar('logo_url', { length: 500 }),
  subscriptionStatus: subscriptionStatusEnum('subscription_status').notNull().default('trial'),
  subscriptionPlan: subscriptionPlanEnum('subscription_plan').notNull().default('solo'),
  trialEndsAt: timestamp('trial_ends_at'),
  subscriptionEndsAt: timestamp('subscription_ends_at'),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }).unique(),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }).unique(),
  organizationId: text('organization_id').unique(),  // Better Auth org.id
  // Formule 1RM par défaut du cabinet (configurable dans les paramètres)
  // Valeurs valides : 'nuzzo_2024' | 'epley_1985' | 'brzycki_1993' | 'mayhew_1992'
  defaultFormula: varchar('default_formula', { length: 50 }).notNull().default('nuzzo_2024'),
  maxPatients: integer('max_patients').notNull().default(50),
  maxUsers: integer('max_users').notNull().default(1),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ([
  check('chronological_dates', sql`${table.trialEndsAt} <= ${table.subscriptionEndsAt}`),
]))

export type Tenant = typeof tenants.$inferSelect
export type NewTenant = typeof tenants.$inferInsert
