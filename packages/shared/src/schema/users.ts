import { pgTable, uuid, varchar, text, boolean, timestamp, pgEnum, jsonb } from 'drizzle-orm/pg-core'
import { tenants } from './tenants'

export const userRoleEnum = pgEnum('user_role', ['owner', 'member', 'admin'])
// 'member' et non 'kine' — correspond à UserRole dans types/index.ts

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id),
  email: varchar('email', { length: 255 }).notNull().unique(),
  betterAuthUserId: text('better_auth_user_id').unique(),  // lien vers Better Auth user.id
  passwordHash: varchar('password_hash', { length: 255 }),  // nullable — Better Auth gère les credentials dans account
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  role: userRoleEnum('role').notNull().default('member'),
  rppsNumber: varchar('rpps_number', { length: 20 }).unique(),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  isActive: boolean('is_active').notNull().default(true),
  emailVerifiedAt: timestamp('email_verified_at'),
  lastLoginAt: timestamp('last_login_at'),
  passwordResetToken: varchar('password_reset_token', { length: 255 }),
  passwordResetExpiresAt: timestamp('password_reset_expires_at'),
  twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
  twoFactorSecret: varchar('two_factor_secret', { length: 255 }),
  preferences: jsonb('preferences'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  deletedAt: timestamp('deleted_at'),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

// Type pour les préférences utilisateur (validé à l'application, pas en DB)
export interface UserPreferences {
  language?: string
  weightUnit?: 'kg'
  roundingStep?: 0.25 | 0.5 | 1.0 | 2.5
  defaultRER?: number
  emailNotifications?: boolean
  // Override individuel de la formule (priorité sur tenant.defaultFormula si défini)
  defaultFormula?: 'nuzzo_2024' | 'epley_1985' | 'brzycki_1993' | 'mayhew_1992'
}
