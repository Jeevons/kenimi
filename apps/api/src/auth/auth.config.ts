import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { drizzle } from 'drizzle-orm/postgres-js'
import { eq, and, isNull } from 'drizzle-orm'
import postgres from 'postgres'
import { organization, magicLink, twoFactor, emailOTP } from 'better-auth/plugins'
import { dash } from '@better-auth/infra'
import { Resend } from 'resend'
import * as schema from '@kenimi/shared'

// Connexion directe — ne pas réutiliser DatabaseService (évite dépendance circulaire)
const databaseUrl = process.env['DATABASE_URL']
if (!databaseUrl) throw new Error('DATABASE_URL is not defined')
const secret = process.env['BETTER_AUTH_SECRET']
if (!secret) throw new Error('BETTER_AUTH_SECRET is not defined')

const client = postgres(databaseUrl)
export const db = drizzle(client, { schema })

const resendApiKey = process.env['RESEND_API_KEY']
if (!resendApiKey) throw new Error('RESEND_API_KEY is not defined')
const resend = new Resend(resendApiKey)
const EMAIL_FROM = process.env['RESEND_FROM'] ?? 'Kenimi <noreply@kenimi.com>'

const OTP_EXPIRES_IN = 600 // secondes — changer ici met à jour l'email automatiquement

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
  trustedProxies: ['127.0.0.1', '::1', '172.16.0.0/12'],
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  user: {
    changeEmail: {
      enabled: true,
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        // Nettoyage des tables business avant que Better Auth supprime son propre enregistrement
        await db.transaction(async (tx) => {
          const [businessUser] = await tx
            .select({ tenantId: schema.users.tenantId, role: schema.users.role })
            .from(schema.users)
            .where(eq(schema.users.betterAuthUserId, user.id))
            .limit(1)

          await tx.delete(schema.users).where(eq(schema.users.betterAuthUserId, user.id))

          if (businessUser?.role === 'owner') {
            await tx.delete(schema.tenants).where(eq(schema.tenants.id, businessUser.tenantId))
          }
        })
      },
    },
  },
  emailVerification: {
    // Utilisé par le changement d'email : user.email contient le nouvel email dans ce contexte
    sendVerificationEmail: async ({ user, url }) => {
      const { error } = await resend.emails.send({
        from: EMAIL_FROM,
        to: user.email,
        subject: 'Confirmez votre nouvel email — Kenimi',
        html: `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fa;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
        <tr><td style="padding-bottom:32px;">
          <span style="font-size:20px;font-weight:700;color:#111827;letter-spacing:-0.5px;">Kenimi</span>
        </td></tr>
        <tr><td style="background:#ffffff;border-radius:16px;padding:40px;box-shadow:0 1px 4px rgba(0,0,0,0.06);">
          <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#111827;">Confirmez votre adresse email</p>
          <p style="margin:0 0 28px;font-size:15px;color:#64748b;line-height:1.6;">
            Pour valider cette adresse email, veuillez cliquer sur le bouton ci-dessous.
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr><td align="center">
              <a href="${url}" style="display:inline-block;background:#007aff;color:#ffffff;font-size:16px;font-weight:600;padding:14px 32px;border-radius:10px;text-decoration:none;">
                Confirmer mon adresse email
              </a>
            </td></tr>
          </table>
          <p style="margin:0;font-size:14px;color:#64748b;line-height:1.6;">
            L'équipe Kenimi
          </p>
        </td></tr>
        <tr><td style="padding-top:24px;text-align:center;">
          <p style="margin:0;font-size:12px;color:#94a3b8;">Kenimi · <a href="https://kenimi.fr" style="color:#94a3b8;">kenimi.fr</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
      })
      if (error) throw new Error(`Email verification failed: ${error.message}`)
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false, // On autorise la session, le middleware gère le blocage
    resetPasswordTokenExpiresIn: 3600, // 1 heure (en secondes)
    sendResetPassword: async ({ user, url }) => {
      const { error } = await resend.emails.send({
        from: EMAIL_FROM,
        to: user.email,
        subject: 'Réinitialisation de votre mot de passe — Kenimi',
        html: `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fa;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
        <tr><td style="padding-bottom:32px;">
          <span style="font-size:20px;font-weight:700;color:#111827;letter-spacing:-0.5px;">Kenimi</span>
        </td></tr>
        <tr><td style="background:#ffffff;border-radius:16px;padding:40px;box-shadow:0 1px 4px rgba(0,0,0,0.06);">
          <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#111827;">Réinitialisation du mot de passe</p>
          <p style="margin:0 0 28px;font-size:15px;color:#64748b;line-height:1.6;">
            Vous avez demandé la réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.
          </p>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr><td align="center">
              <a href="${url}" style="display:inline-block;background:#007aff;color:#ffffff;font-size:16px;font-weight:600;padding:14px 32px;border-radius:10px;text-decoration:none;">
                Réinitialiser mon mot de passe
              </a>
            </td></tr>
          </table>
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border-radius:10px;margin-bottom:28px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;font-size:13px;color:#92400e;line-height:1.5;">
                <strong>Ce lien expire dans 1 heure.</strong><br>
                Vous n'avez pas demandé cette réinitialisation ? Ignorez cet email.
              </p>
            </td></tr>
          </table>
          <p style="margin:0;font-size:14px;color:#64748b;line-height:1.6;">
            L'équipe Kenimi
          </p>
        </td></tr>
        <tr><td style="padding-top:24px;text-align:center;">
          <p style="margin:0;font-size:12px;color:#94a3b8;">Kenimi · <a href="https://kenimi.fr" style="color:#94a3b8;">kenimi.fr</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
      })
      if (error) throw new Error(`Reset password email failed: ${error.message}`)
    },
  },
  rateLimit: {
    enabled: true,
    windowSize: 1800, // 30 minutes
    maxRequests: 5,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // Garde : user.name requis — dériver depuis l'email si absent
          const resolvedName = user.name?.trim() || user.email.split('@')[0] || 'utilisateur'

          // Idempotence : si un business user existe déjà pour ce Better Auth user, on skip
          const [existing] = await db
            .select({ id: schema.users.id })
            .from(schema.users)
            .where(eq(schema.users.betterAuthUserId, user.id))
            .limit(1)
          if (existing) return

          const orgId = crypto.randomUUID()
          const nameParts = resolvedName.split(/\s+/)
          const firstName: string = String(nameParts[0])
          const lastName: string = nameParts.slice(1).join(' ')
          const baseSlug = slugify(resolvedName) || 'org'
          const orgSlug = `${baseSlug}-${orgId.replace(/-/g, '').slice(0, 12)}`
          const tenantId = crypto.randomUUID()

          // Transaction atomique — rollback si l'un des inserts échoue
          try {
            await db.transaction(async (tx) => {
              await tx.insert(schema.organization).values({
                id: orgId,
                name: resolvedName,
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
                name: resolvedName,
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
          } catch (err) {
            throw err
          }
        },
      },
      update: {
        after: async (user) => {
          // Synchronisation de l'email et du statut emailVerifiedAt dans les tables business
          try {
            await db.transaction(async (tx) => {
              const updateData: Partial<typeof schema.users.$inferInsert> = {
                email: user.email,
                updatedAt: new Date(),
              }

              // Sync emailVerifiedAt une seule fois (idempotent via IS NULL)
              if (user.emailVerified) {
                await tx.update(schema.users)
                  .set({ emailVerifiedAt: new Date() })
                  .where(and(
                    eq(schema.users.betterAuthUserId, user.id),
                    isNull(schema.users.emailVerifiedAt),
                  ))
              }

              await tx.update(schema.users)
                .set(updateData)
                .where(eq(schema.users.betterAuthUserId, user.id))

              const [u] = await tx.select({ tenantId: schema.users.tenantId, role: schema.users.role })
                .from(schema.users)
                .where(eq(schema.users.betterAuthUserId, user.id))
                .limit(1)

              if (u?.role === 'owner') {
                await tx.update(schema.tenants)
                  .set({ email: user.email, updatedAt: new Date() })
                  .where(eq(schema.tenants.id, u.tenantId))
              }
            })
          } catch (err) {
            console.error('[Auth Hook] Error syncing user update:', err instanceof Error ? err.message : String(err))
          }
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          try {
            await db.update(schema.users)
              .set({ lastLoginAt: new Date() })
              .where(eq(schema.users.betterAuthUserId, session.userId))
          } catch (err) {
            console.error('[Auth Hook] Error updating lastLoginAt:', err instanceof Error ? err.message : String(err))
          }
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
    emailOTP({
      otpLength: 6,
      expiresIn: OTP_EXPIRES_IN,
      sendVerificationOnSignUp: false, // L'envoi est déclenché manuellement dans RegisterForm (coordonné avec le cookie sécurisé)
      overrideDefaultEmailVerification: true,
      storeOTP: 'hashed',
      allowedAttempts: 5,
      sendVerificationOTP: async ({ email, otp }) => {
        const expiresInMinutes = Math.round(OTP_EXPIRES_IN / 60)
        const { error } = await resend.emails.send({
          from: EMAIL_FROM,
          to: email,
          subject: 'Votre code de vérification — Kenimi',
          html: `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fa;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

        <!-- Logo -->
        <tr><td style="padding-bottom:32px;">
          <span style="font-size:20px;font-weight:700;color:#111827;letter-spacing:-0.5px;">Kenimi</span>
        </td></tr>

        <!-- Card -->
        <tr><td style="background:#ffffff;border-radius:16px;padding:40px;box-shadow:0 1px 4px rgba(0,0,0,0.06);">

          <!-- Greeting -->
          <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#111827;">Bienvenue sur Kenimi&nbsp;👋</p>
          <p style="margin:0 0 28px;font-size:15px;color:#64748b;line-height:1.6;">
            Merci de vous inscrire. Pour finaliser la création de votre compte, entrez le code ci-dessous dans l'application.
          </p>

          <!-- OTP block -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
            <tr><td align="center" style="background:#f0f6ff;border-radius:12px;padding:28px 24px;">
              <span style="font-size:40px;font-weight:800;letter-spacing:14px;color:#007aff;font-variant-numeric:tabular-nums;">${otp}</span>
              <p style="margin:12px 0 0;font-size:13px;color:#94a3b8;">Ce code expire dans <strong>${expiresInMinutes} minutes</strong></p>
            </td></tr>
          </table>

          <!-- Security note -->
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border-radius:10px;padding:0;margin-bottom:28px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;font-size:13px;color:#92400e;line-height:1.5;">
                <strong>Vous n'avez pas demandé ce code ?</strong><br>
                Ignorez simplement cet email. Votre compte restera sécurisé.
              </p>
            </td></tr>
          </table>

          <p style="margin:0;font-size:14px;color:#64748b;line-height:1.6;">
            À tout de suite sur Kenimi,<br>
            <strong style="color:#111827;">L'équipe Kenimi</strong>
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding-top:24px;text-align:center;">
          <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;">
            Kenimi · Logiciel de gestion pour kinésithérapeutes<br>
            <a href="https://kenimi.fr" style="color:#94a3b8;">kenimi.fr</a>
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
        })
        if (error) {
          throw new Error(`OTP delivery failed: ${error.message}`)
        }
      },
    }),
    // Note: stripe plugin configuré en Story 6.x
  ],
})

export type Auth = typeof auth
