import { headers } from 'next/headers'
import { API_URL } from './api-url'

export interface SessionUser {
  /** Identifiant applicatif (`users.id`) — nécessaire pour « Mon portefeuille » (PAT-02). */
  id: string
  firstName: string | null
  lastName: string | null
  email: string
  emailVerified: boolean
  rppsNumber?: string | null
  preferences?: Record<string, unknown>
}

export interface SessionTenant {
  subscriptionStatus: string
  trialEndsAt: string | null
}

export interface SessionData {
  user: SessionUser | null
  tenant: SessionTenant | null
}

export async function getServerSession(): Promise<SessionData | null> {
  const reqHeaders = await headers()
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/me`, {
      headers: { cookie: reqHeaders.get('cookie') ?? '' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data: unknown = await res.json()
    if (!data || typeof data !== 'object') return null
    const obj = data as Record<string, unknown>
    const rawUser = obj.user
    if (!rawUser || typeof rawUser !== 'object') {
      return { user: null, tenant: (obj.tenant as SessionTenant) ?? null }
    }
    const u = rawUser as Record<string, unknown>
    if (typeof u.id !== 'string') {
      return { user: null, tenant: (obj.tenant as SessionTenant) ?? null }
    }
    const user: SessionUser = {
      id: u.id,
      firstName: (u.firstName as string | null) ?? null,
      lastName: (u.lastName as string | null) ?? null,
      email: String(u.email ?? ''),
      emailVerified: Boolean(u.emailVerified),
      rppsNumber: (u.rppsNumber as string | null) ?? null,
      preferences: (u.preferences as Record<string, unknown>) ?? undefined,
    }
    return {
      user,
      tenant: (obj.tenant as SessionTenant) ?? null,
    }
  } catch {
    return null
  }
}
