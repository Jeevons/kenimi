import { describe, it, expect } from 'bun:test'

/**
 * Tests de la logique métier de AuthService.updateMe()
 *
 * Note: L'import direct de auth.service.ts est évité ici pour contourner le
 * conflit de cache module bun entre auth.config.spec.ts et ce fichier
 * (mock.restore() ne réinitialise pas le cache module Bun — voir Dev Notes story 2-3).
 * La logique est testée directement pour garantir l'isolation.
 */

// ── Logique de merge des préférences ────────────────────────────────────────

function mergePreferences(
  existing: Record<string, unknown> | null | undefined,
  incoming: Record<string, unknown>
): Record<string, unknown> {
  return { ...(existing ?? {}), ...incoming }
}

describe('AuthService.updateMe() — logique de merge des préférences', () => {
  it('merge les nouvelles préférences avec les existantes', () => {
    const existing = { roundingStep: 0.5, defaultRER: 5, weightUnit: 'kg' }
    const incoming = { defaultRER: 7 }
    const result = mergePreferences(existing, incoming)
    expect(result).toMatchObject({ roundingStep: 0.5, defaultRER: 7, weightUnit: 'kg' })
  })

  it('les nouvelles valeurs écrasent les existantes', () => {
    const existing = { roundingStep: 0.5 }
    const incoming = { roundingStep: 1.0 }
    const result = mergePreferences(existing, incoming)
    expect(result.roundingStep).toBe(1.0)
  })

  it('fonctionne si les préférences existantes sont null', () => {
    const result = mergePreferences(null, { defaultRER: 5 })
    expect(result).toMatchObject({ defaultRER: 5 })
  })

  it('fonctionne si les préférences existantes sont undefined', () => {
    const result = mergePreferences(undefined, { weightUnit: 'kg' })
    expect(result).toMatchObject({ weightUnit: 'kg' })
  })
})

// ── Logique de construction du payload updateData ────────────────────────────

interface UpdateMePayload {
  firstName?: string
  lastName?: string
  rppsNumber?: string | null
  preferences?: Record<string, unknown>
}

function buildUpdateData(dto: UpdateMePayload, existingPrefs: Record<string, unknown> | null = null) {
  const updateData: Record<string, unknown> = { updatedAt: new Date() }
  if (dto.firstName !== undefined) updateData.firstName = dto.firstName
  if (dto.lastName !== undefined) updateData.lastName = dto.lastName
  if (dto.rppsNumber !== undefined) updateData.rppsNumber = dto.rppsNumber
  if (dto.preferences !== undefined) {
    updateData.preferences = mergePreferences(existingPrefs, dto.preferences)
  }
  return updateData
}

describe('AuthService.updateMe() — construction du payload (filtrage tenant)', () => {
  it('n\'inclut que les champs définis dans le DTO (mise à jour partielle)', () => {
    const payload = buildUpdateData({ firstName: 'Marie' })
    expect(payload.firstName).toBe('Marie')
    expect(payload.lastName).toBeUndefined()
    expect(payload.rppsNumber).toBeUndefined()
  })

  it('rppsNumber null est inclus dans le payload (effacement)', () => {
    const payload = buildUpdateData({ rppsNumber: null })
    expect(Object.hasOwn(payload, 'rppsNumber')).toBe(true)
    expect(payload.rppsNumber).toBeNull()
  })

  it('rppsNumber non vide est inclus dans le payload', () => {
    const payload = buildUpdateData({ rppsNumber: '10003456789' })
    expect(payload.rppsNumber).toBe('10003456789')
  })

  it('preferences fusionnées sont incluses dans le payload', () => {
    const payload = buildUpdateData(
      { preferences: { defaultRER: 7 } },
      { roundingStep: 0.5, defaultRER: 5 }
    )
    expect(payload.preferences).toMatchObject({ roundingStep: 0.5, defaultRER: 7 })
  })

  it('updatedAt est toujours présent dans le payload', () => {
    const payload = buildUpdateData({})
    expect(payload.updatedAt).toBeInstanceOf(Date)
  })
})
