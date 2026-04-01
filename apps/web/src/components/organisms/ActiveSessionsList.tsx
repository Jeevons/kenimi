'use client'

import { useEffect, useState } from 'react'
import { authClient } from '@/lib/auth-client'

interface BetterAuthSession {
  id: string
  userId: string
  token: string
  expiresAt: Date | string
  ipAddress?: string | null
  userAgent?: string | null
  createdAt: Date | string
  updatedAt: Date | string
}

function parseUserAgent(ua: string | null | undefined): string {
  if (!ua) return 'Appareil inconnu'
  if (ua.includes('Edg/') || ua.includes('Edge/')) return 'Edge'
  if (ua.includes('Chrome')) return 'Chrome'
  if (ua.includes('Firefox')) return 'Firefox'
  if (ua.includes('Safari')) return 'Safari'
  return 'Navigateur inconnu'
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ActiveSessionsList() {
  const [sessions, setSessions] = useState<BetterAuthSession[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [revokingTokens, setRevokingTokens] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const { data: sessionData, isPending: isSessionPending } = authClient.useSession()
  const currentToken = isSessionPending ? undefined : sessionData?.session?.token

  const fetchSessions = async () => {
    setError(null)
    try {
      const { data } = await authClient.listSessions()
      setSessions((data as BetterAuthSession[]) ?? [])
    } catch {
      setError('Impossible de charger les sessions actives.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSessions()
  }, [])

  const handleRevoke = async (token: string) => {
    if (revokingTokens.has(token)) return
    setRevokingTokens(prev => new Set(prev).add(token))
    try {
      await authClient.revokeSession({ token })
      await fetchSessions()
    } catch {
      setError('Impossible de révoquer cette session. Réessayez.')
    } finally {
      setRevokingTokens(prev => {
        const next = new Set(prev)
        next.delete(token)
        return next
      })
    }
  }

  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Sessions actives</h2>
      <p className="mb-6 text-sm text-[#64748B]">
        Gérez les appareils connectés à votre compte. Révoquez les accès suspects.
      </p>

      {error && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <p className="text-sm text-gray-500">Aucune session active trouvée.</p>
      ) : (
        <ul className="space-y-3">
          {sessions.map((session) => {
            const isCurrent = session.token === currentToken
            return (
              <li
                key={session.id}
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-4 py-3"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800">
                      {parseUserAgent(session.userAgent)}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-[#007AFF]/10 px-2 py-0.5 text-xs font-semibold text-[#007AFF]">
                        Session actuelle
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[#64748B]">
                    Dernière activité : {formatDate(session.updatedAt)}
                    {' · '}
                    IP : {session.ipAddress ?? 'inconnue'}
                  </span>
                </div>

                {!isCurrent && (
                  <button
                    onClick={() => handleRevoke(session.token)}
                    disabled={revokingTokens.has(session.token)}
                    className="ml-4 rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition-all hover:bg-red-50 disabled:opacity-60"
                  >
                    {revokingTokens.has(session.token) ? 'Révocation...' : 'Révoquer'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
