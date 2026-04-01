import { createHmac, timingSafeEqual } from 'crypto'

const EXPIRY_MS = 15 * 60 * 1000 // 15 minutes

function requireSecretForSigning(): string {
  const v = process.env.BETTER_AUTH_SECRET
  if (!v) throw new Error('BETTER_AUTH_SECRET environment variable is required')
  return v
}

function signPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

function toBase64url(str: string): string {
  return Buffer.from(str).toString('base64url')
}

function fromBase64url(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8')
}

export function generateVerifyEmailToken(email: string): string {
  const secret = requireSecretForSigning()
  const payload = toBase64url(JSON.stringify({ email, exp: Date.now() + EXPIRY_MS }))
  const sig = signPayload(payload, secret)
  return `${payload}.${sig}`
}

/**
 * Vérifie un token cookie. Sans secret (ex. `next build`), renvoie `null` au lieu de lever :
 * la page /verify-email peut être évaluée avec un cookie factice ou sans env.
 */
export function verifyVerifyEmailToken(token: string): string | null {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) return null

  const dotIndex = token.lastIndexOf('.')
  if (dotIndex === -1) return null

  const payload = token.slice(0, dotIndex)
  const sig = token.slice(dotIndex + 1)

  const expected = signPayload(payload, secret)

  try {
    const sigBuf = Buffer.from(sig, 'base64url')
    const expectedBuf = Buffer.from(expected, 'base64url')
    if (sigBuf.length !== expectedBuf.length) return null
    if (!timingSafeEqual(sigBuf, expectedBuf)) return null
  } catch {
    return null
  }

  try {
    const { email, exp } = JSON.parse(fromBase64url(payload)) as { email: string; exp: number }
    if (typeof email !== 'string' || typeof exp !== 'number') return null
    if (Date.now() > exp) return null
    return email
  } catch {
    return null
  }
}
