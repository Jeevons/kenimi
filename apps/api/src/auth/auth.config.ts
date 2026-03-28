import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { organization } from 'better-auth/plugins'
import { magicLink } from 'better-auth/plugins'
import { twoFactor } from 'better-auth/plugins'
import { dash } from '@better-auth/infra'
import * as schema from '@kenimi/shared'

// Connexion directe — ne pas réutiliser DatabaseService (évite dépendance circulaire)
const databaseUrl = process.env['DATABASE_URL']
if (!databaseUrl) throw new Error('DATABASE_URL is not defined')
const secret = process.env['BETTER_AUTH_SECRET']
if (!secret) throw new Error('BETTER_AUTH_SECRET is not defined')

const client = postgres(databaseUrl)
const db = drizzle(client, { schema })

export const auth = betterAuth({
  secret,
  baseURL: process.env['BETTER_AUTH_URL'] ?? 'http://localhost:3001',
  trustedOrigins: [process.env['WEB_URL'] ?? 'http://localhost:3000'],
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  plugins: [
    organization(),
    magicLink({
      sendMagicLink: async (_data) => {
        // Placeholder — implémentation Resend en Story 2.1
      },
    }),
    twoFactor(),
    dash(),
    // Note: stripe plugin configuré en Story 6.x
  ],
})

export type Auth = typeof auth
