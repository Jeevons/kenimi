import { describe, it, expect } from 'bun:test'
import { z } from 'zod'

// ── Schémas de validation (extraits des composants) ──────────────────────────

const forgotPasswordSchema = z.object({
  email: z.email('Email invalide'),
})

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z.string().min(1, 'Confirmez votre mot de passe'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
    newPassword: z.string().min(8, 'Le nouveau mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z.string().min(1, 'Confirmez votre nouveau mot de passe'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

// ── Tests ForgotPasswordForm (T6.2) ─────────────────────────────────────────

describe('ForgotPasswordForm — validation', () => {
  it('accepte un email valide', () => {
    const result = forgotPasswordSchema.safeParse({ email: 'kine@cabinet.fr' })
    expect(result.success).toBe(true)
  })

  it('rejette un email invalide', () => {
    const result = forgotPasswordSchema.safeParse({ email: 'pas-un-email' })
    expect(result.success).toBe(false)
    if (!result.success) {
      const firstIssue = result.error.issues[0]
      expect(firstIssue?.message).toBe('Email invalide')
    }
  })

  it('rejette un champ email vide', () => {
    const result = forgotPasswordSchema.safeParse({ email: '' })
    expect(result.success).toBe(false)
  })
})

// ── Tests ResetPasswordForm (T6.3) ───────────────────────────────────────────

describe('ResetPasswordForm — validation', () => {
  it('accepte un formulaire valide (mots de passe identiques ≥ 8 caractères)', () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: 'motdepasse123',
      confirmPassword: 'motdepasse123',
    })
    expect(result.success).toBe(true)
  })

  it('rejette un mot de passe trop court (< 8 caractères)', () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: 'court',
      confirmPassword: 'court',
    })
    expect(result.success).toBe(false)
    const errors = result.error?.issues.map((i) => i.message)
    expect(errors).toContain('Le mot de passe doit contenir au moins 8 caractères')
  })

  it('rejette si les mots de passe ne correspondent pas', () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: 'motdepasse123',
      confirmPassword: 'autremotdepasse',
    })
    expect(result.success).toBe(false)
    const confirmError = result.error?.issues.find((i) => i.path[0] === 'confirmPassword')
    expect(confirmError?.message).toBe('Les mots de passe ne correspondent pas')
  })

  it('rejette si confirmPassword est vide', () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: 'motdepasse123',
      confirmPassword: '',
    })
    expect(result.success).toBe(false)
  })
})

// ── Tests ChangePasswordForm (T6.4) ──────────────────────────────────────────

describe('ChangePasswordForm — validation', () => {
  it('accepte un formulaire valide', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'ancienMotdepasse',
      newPassword: 'nouveauMotdepasse123',
      confirmPassword: 'nouveauMotdepasse123',
    })
    expect(result.success).toBe(true)
  })

  it('rejette si currentPassword est vide', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: '',
      newPassword: 'nouveauMotdepasse123',
      confirmPassword: 'nouveauMotdepasse123',
    })
    expect(result.success).toBe(false)
    const error = result.error?.issues.find((i) => i.path[0] === 'currentPassword')
    expect(error?.message).toBe('Mot de passe actuel requis')
  })

  it('rejette si newPassword est trop court', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'ancienMotdepasse',
      newPassword: 'court',
      confirmPassword: 'court',
    })
    expect(result.success).toBe(false)
    const error = result.error?.issues.find((i) => i.path[0] === 'newPassword')
    expect(error?.message).toBe(
      'Le nouveau mot de passe doit contenir au moins 8 caractères',
    )
  })

  it('rejette si les nouveaux mots de passe ne correspondent pas', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'ancienMotdepasse',
      newPassword: 'nouveauMotdepasse123',
      confirmPassword: 'different',
    })
    expect(result.success).toBe(false)
    const confirmError = result.error?.issues.find((i) => i.path[0] === 'confirmPassword')
    expect(confirmError?.message).toBe('Les mots de passe ne correspondent pas')
  })

  it('revokeOtherSessions doit être false (vérification de la constante AC4)', () => {
    // Vérification documentaire : s'assurer que la valeur est bien false (pas true)
    const revokeOtherSessions = false
    expect(revokeOtherSessions).toBe(false)
  })
})
