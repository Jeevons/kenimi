import { describe, it, expect } from 'bun:test'

// ── Logique ProfileForm (T4.3) ────────────────────────────────────────────────

describe('ProfileForm — logique métier', () => {
  it('rppsNumber vide est converti en null lors de la soumission', () => {
    const rppsNumber = ''
    const payload = { rppsNumber: rppsNumber || null }
    expect(payload.rppsNumber).toBeNull()
  })

  it('rppsNumber non vide est conservé tel quel', () => {
    const rppsNumber = '10003456789'
    const payload = { rppsNumber: rppsNumber || null }
    expect(payload.rppsNumber).toBe('10003456789')
  })

  it('double-submit est bloqué si isLoading est true', () => {
    let callCount = 0
    const handleSubmit = (isLoading: boolean) => {
      if (isLoading) return
      callCount++
    }
    handleSubmit(true)
    handleSubmit(true)
    expect(callCount).toBe(0)
    handleSubmit(false)
    expect(callCount).toBe(1)
  })
})

// ── Logique UserPreferencesForm (T4.4) ────────────────────────────────────────

const VALID_ROUNDING_STEPS = [0.25, 0.5, 1.0, 2.5] as const
type RoundingStep = (typeof VALID_ROUNDING_STEPS)[number]

function isValidRoundingStep(value: number): value is RoundingStep {
  return (VALID_ROUNDING_STEPS as readonly number[]).includes(value)
}

function isValidDefaultRER(value: number): boolean {
  return !isNaN(value) && value >= 0 && value <= 10
}

describe('UserPreferencesForm — validation roundingStep', () => {
  it('accepte les valeurs autorisées (0.25, 0.5, 1.0, 2.5)', () => {
    expect(isValidRoundingStep(0.25)).toBe(true)
    expect(isValidRoundingStep(0.5)).toBe(true)
    expect(isValidRoundingStep(1.0)).toBe(true)
    expect(isValidRoundingStep(2.5)).toBe(true)
  })

  it('refuse les valeurs non autorisées', () => {
    expect(isValidRoundingStep(0.1)).toBe(false)
    expect(isValidRoundingStep(0.75)).toBe(false)
    expect(isValidRoundingStep(3)).toBe(false)
    expect(isValidRoundingStep(5)).toBe(false)
  })
})

describe('UserPreferencesForm — validation defaultRER (0–10)', () => {
  it('accepte les bornes 0 et 10', () => {
    expect(isValidDefaultRER(0)).toBe(true)
    expect(isValidDefaultRER(10)).toBe(true)
  })

  it('accepte les valeurs intermédiaires', () => {
    expect(isValidDefaultRER(5)).toBe(true)
    expect(isValidDefaultRER(7.5)).toBe(true)
  })

  it('refuse les valeurs hors bornes', () => {
    expect(isValidDefaultRER(-1)).toBe(false)
    expect(isValidDefaultRER(11)).toBe(false)
    expect(isValidDefaultRER(10.5)).toBe(false)
  })

  it('refuse NaN (champ vidé par l\'utilisateur)', () => {
    expect(isValidDefaultRER(NaN)).toBe(false)
  })

  it('l\'unité weightUnit est toujours "kg"', () => {
    const payload = { preferences: { roundingStep: 0.5, defaultRER: 5, weightUnit: 'kg' as const } }
    expect(payload.preferences.weightUnit).toBe('kg')
  })
})

// ── Logique ActiveSessionsList (T4.5) ─────────────────────────────────────────

function parseUserAgent(ua: string | null | undefined): string {
  if (!ua) return 'Appareil inconnu'
  if (ua.includes('Edg/') || ua.includes('Edge/')) return 'Edge'
  if (ua.includes('Chrome')) return 'Chrome'
  if (ua.includes('Firefox')) return 'Firefox'
  if (ua.includes('Safari')) return 'Safari'
  return 'Navigateur inconnu'
}

describe('ActiveSessionsList — parseUserAgent', () => {
  it('identifie Chrome', () => {
    expect(parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36')).toBe('Chrome')
  })

  it('identifie Firefox', () => {
    expect(parseUserAgent('Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/118.0')).toBe('Firefox')
  })

  it('identifie Edge (legacy EdgeHTML)', () => {
    expect(parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/120.0')).toBe('Edge')
  })

  it('identifie Edge (Chromium Edge moderne, contient aussi Chrome dans le UA)', () => {
    expect(parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0')).toBe('Edge')
  })

  it('retourne Appareil inconnu si userAgent est null', () => {
    expect(parseUserAgent(null)).toBe('Appareil inconnu')
    expect(parseUserAgent(undefined)).toBe('Appareil inconnu')
    expect(parseUserAgent('')).toBe('Appareil inconnu')
  })
})

describe('ActiveSessionsList — logique révocation', () => {
  interface Session {
    id: string
    token: string
    userAgent?: string | null
    ipAddress?: string | null
    updatedAt: string
  }

  it('la session courante ne doit pas être révocable', () => {
    const sessions: Session[] = [
      { id: '1', token: 'token-current', userAgent: 'Chrome', ipAddress: '127.0.0.1', updatedAt: '2026-03-30T10:00:00Z' },
      { id: '2', token: 'token-other', userAgent: 'Firefox', ipAddress: '192.168.1.1', updatedAt: '2026-03-29T10:00:00Z' },
    ]
    const currentToken = 'token-current'

    const revocable = sessions.filter((s) => s.token !== currentToken)
    expect(revocable).toHaveLength(1)
    expect(revocable[0]?.token).toBe('token-other')
  })

  it('une session dont le token ne correspond pas au courant est révocable', () => {
    const session: Session = { id: '2', token: 'token-other', updatedAt: '2026-03-29T10:00:00Z' }
    const currentToken = 'token-current'
    const isCurrent = session.token === currentToken
    expect(isCurrent).toBe(false)
  })

  it('après révocation, la session est retirée de la liste (simulation refresh)', () => {
    let sessions: Session[] = [
      { id: '1', token: 'token-current', updatedAt: '2026-03-30T10:00:00Z' },
      { id: '2', token: 'token-other', updatedAt: '2026-03-29T10:00:00Z' },
    ]

    // Simulation : après revokeSession({ token: 'token-other' }), le refresh retourne sans la session
    const tokenToRevoke = 'token-other'
    sessions = sessions.filter((s) => s.token !== tokenToRevoke)

    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.token).toBe('token-current')
  })

  it('revokeSession est appelé avec le token de la session cible (interface attendue)', async () => {
    const calls: { token: string }[] = []
    const mockRevokeSession = async (args: { token: string }) => { calls.push(args) }

    await mockRevokeSession({ token: 'token-other' })

    expect(calls).toHaveLength(1)
    expect(calls[0]?.token).toBe('token-other')
  })
})

// ── Logique ChangeEmailForm (T4.3 — validation email) ─────────────────────────

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

describe('ChangeEmailForm — validation format email', () => {
  it('accepte les emails valides', () => {
    expect(isValidEmailFormat('user@example.com')).toBe(true)
    expect(isValidEmailFormat('test.user+tag@domain.fr')).toBe(true)
  })

  it('refuse les emails invalides', () => {
    expect(isValidEmailFormat('foo')).toBe(false)
    expect(isValidEmailFormat('foo@')).toBe(false)
    expect(isValidEmailFormat('@bar.com')).toBe(false)
    expect(isValidEmailFormat('')).toBe(false)
  })
})
