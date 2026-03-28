import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { organization, magicLink, twoFactor } from 'better-auth/plugins'
import { dash } from '@better-auth/infra'
import { Resend } from 'resend'
import * as schema from '@kenimi/shared'

// Connexion directe — ne pas réutiliser DatabaseService (évite dépendance circulaire)
const databaseUrl = process.env['DATABASE_URL']
if (!databaseUrl) throw new Error('DATABASE_URL is not defined')
const secret = process.env['BETTER_AUTH_SECRET']
if (!secret) throw new Error('BETTER_AUTH_SECRET is not defined')

const client = postgres(databaseUrl)
const db = drizzle(client, { schema })

const resend = new Resend(process.env['RESEND_API_KEY'])
const EMAIL_FROM = process.env['RESEND_FROM'] ?? 'Kenimi <noreply@kenimi.fr>'

// Slugify : convertit un nom en slug URL-safe
function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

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
    requireEmailVerification: true,
    sendVerificationEmail: async ({ user, url }: { user: { email: string; name: string }, url: string }) => {
      await resend.emails.send({
        from: EMAIL_FROM,
        to: user.email,
        subject: 'Vérifiez votre email Kenimi',
        html: `
          <h2>Bienvenue sur Kenimi !</h2>
          <p>Cliquez sur le lien ci-dessous pour vérifier votre email :</p>
          <a href="${url}" style="display:inline-block;padding:12px 24px;background:#6366f1;color:white;border-radius:8px;text-decoration:none;">
            Vérifier mon email
          </a>
          <p style="color:#6b7280;font-size:14px;margin-top:16px;">
            Ce lien expire dans 24 heures. Si vous n'avez pas créé de compte, ignorez cet email.
          </p>
        `,
      })
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          const orgId = crypto.randomUUID()
          const nameParts = user.name.trim().split(/\s+/)
          const firstName: string = String(nameParts[0] ?? user.email)
          const lastName: string = nameParts.slice(1).join(' ') || firstName
          const orgSlug = `${slugify(user.name)}-${orgId.slice(0, 8)}`
          const tenantId = crypto.randomUUID()

          // Transaction atomique — rollback si l'un des inserts échoue
          await db.transaction(async (tx) => {
            await tx.insert(schema.organization).values({
              id: orgId,
              name: user.name,
              slug: orgSlug,
              createdAt: new Date(),
            })

            await tx.insert(schema.member).values({
              id: crypto.randomUUID(),
              organizationId: orgId,
              userId: user.id,
              role: 'owner',
              createdAt: new Date(),
            })

            await tx.insert(schema.tenants).values({
              id: tenantId,
              organizationId: orgId,
              name: user.name,
              slug: orgSlug,
              email: user.email,
              subscriptionStatus: 'trial',
              trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            })

            await tx.insert(schema.users).values({
              tenantId: tenantId,
              betterAuthUserId: user.id,
              email: user.email,
              firstName,
              lastName,
              role: 'owner',
              // passwordHash null — Better Auth gère les credentials dans `account`
            })
          })
        },
      },
    },
  },
  plugins: [
    organization(),
    magicLink({
      sendMagicLink: async (_data) => {
        // Placeholder — implémentation en Story V2 (portail patient)
      },
    }),
    twoFactor(),
    dash(),
    // Note: stripe plugin configuré en Story 6.x
  ],
})

export type Auth = typeof auth
