import { describe, it, expect, mock, beforeEach, afterEach } from 'bun:test'

// Mock ENV avant les imports pour éviter l'erreur d'initialisation Better Auth
process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test'
process.env.BETTER_AUTH_SECRET = 'test-secret-at-least-32-chars-long'
process.env.RESEND_API_KEY = 're_test_api_key'

// Mock des dépendances lourdes
const mockSend = mock(() => Promise.resolve({ data: {}, error: null }))
mock.module('resend', () => ({
  Resend: class {
    emails = { send: mockSend }
  },
}))

mock.module('postgres', () => ({
  default: () => ({}),
}))

mock.module('drizzle-orm/postgres-js', () => ({
  drizzle: () => ({
    select: () => ({ from: () => ({ where: () => ({ limit: () => [] }) }) }),
    transaction: () => Promise.resolve(),
  }),
}))

mock.module('better-auth/adapters/drizzle', () => ({
  drizzleAdapter: () => ({}),
}))

mock.module('better-auth', () => ({
  betterAuth: (config: any) => ({ _config: config }),
}))

mock.module('better-auth/plugins', () => ({
  organization: () => ({}),
  magicLink: () => ({}),
  twoFactor: () => ({}),
  emailOTP: () => ({}),
}))

mock.module('@better-auth/infra', () => ({
  dash: () => ({}),
}))

mock.module('@kenimi/shared', () => ({}))

describe('auth.config — sendResetPassword', () => {
  let sendResetPassword: ((params: { user: { email: string }; url: string }) => Promise<void>) | undefined

  beforeEach(async () => {
    mockSend.mockClear()
    // Récupérer la config Better Auth
    const { auth } = await import('./auth.config')
    const config = (auth as any)._config
    sendResetPassword = config?.emailAndPassword?.sendResetPassword
  })

  afterEach(() => {
    mock.restore()
  })

  it('sendResetPassword est défini dans emailAndPassword', () => {
    expect(sendResetPassword).toBeDefined()
    expect(typeof sendResetPassword).toBe('function')
  })

  it('resetPasswordTokenExpiresIn est configuré à 3600 secondes (1 heure)', async () => {
    const { auth } = await import('./auth.config')
    const config = (auth as any)._config
    expect(config?.emailAndPassword?.resetPasswordTokenExpiresIn).toBe(3600)
  })

  it('sendResetPassword appelle resend.emails.send avec les bonnes propriétés', async () => {
    if (!sendResetPassword) throw new Error('sendResetPassword non défini')

    const user = { email: 'kine@cabinet.fr' }
    const url = 'https://app.kenimi.fr/reset-password?token=abc123'

    await sendResetPassword({ user, url })

    expect(mockSend).toHaveBeenCalledTimes(1)
    // Vérification via les appels enregistrés (typage permissif nécessaire pour les mocks bun:test)
    const calls = mockSend.mock.calls as unknown as Array<[Record<string, unknown>]>
    const callArgs = calls[0]?.[0]
    expect(callArgs?.to).toBe('kine@cabinet.fr')
    expect(typeof callArgs?.subject === 'string' && callArgs.subject.includes('Réinitialisation')).toBe(true)
    expect(typeof callArgs?.html === 'string' && callArgs.html.includes(url)).toBe(true)
    expect(typeof callArgs?.html === 'string' && callArgs.html.includes('1 heure')).toBe(true)
  })

  it('sendResetPassword lève une erreur si Resend retourne une erreur', async () => {
    if (!sendResetPassword) throw new Error('sendResetPassword non défini')

    ;(mockSend as unknown as { mockResolvedValueOnce: (v: unknown) => void }).mockResolvedValueOnce({ data: null, error: { message: 'API key invalid' } })

    const user = { email: 'kine@cabinet.fr' }
    const url = 'https://app.kenimi.fr/reset-password?token=abc123'

    await expect(sendResetPassword({ user, url })).rejects.toThrow('Reset password email failed')
  })
})
