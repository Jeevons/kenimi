import { headers } from 'next/headers'
import { API_URL } from './api-url'

export interface SessionUser {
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
    return {
      user: (obj.user as SessionUser) ?? null,
      tenant: (obj.tenant as SessionTenant) ?? null,
    }
  } catch {
    return null
  }
}
