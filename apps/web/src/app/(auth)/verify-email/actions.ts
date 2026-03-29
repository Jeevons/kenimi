'use server'

import { cookies } from 'next/headers'
import { generateVerifyEmailToken } from '@/lib/verify-email-token'

const VERIFY_EMAIL_COOKIE = 'kenimi_verify_email_payload'

/**
 * Prépare la vérification d'email en déposant un cookie sécurisé et éphémère.
 * Cela évite d'exposer l'email ou un token dans l'URL (protection énumération & Referer).
 */
export async function prepareEmailVerification(email: string) {
  const token = generateVerifyEmailToken(email)
  const cookieStore = await cookies()

  cookieStore.set(VERIFY_EMAIL_COOKIE, token, {
    httpOnly: true, // Invisible pour le JavaScript (protection XSS)
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 15 * 60, // 15 minutes (même durée que le token)
  })

  return { success: true }
}

/**
 * Nettoie le cookie de vérification après usage.
 */
export async function clearEmailVerificationCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(VERIFY_EMAIL_COOKIE)
}
