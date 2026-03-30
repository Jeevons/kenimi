'use client'

import { useState } from 'react'
import { z } from 'zod'
import { FormField } from '@/components/molecules/FormField'
import { PasswordInput } from '@/components/molecules/PasswordInput'
import { authClient } from '@/lib/auth-client'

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

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>

export function ChangePasswordForm() {
  const [formData, setFormData] = useState<ChangePasswordFormData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof ChangePasswordFormData, string>>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const handleChange = (field: keyof ChangePasswordFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (serverError) setServerError(null)
    if (isSuccess) setIsSuccess(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setServerError(null)
    setIsSuccess(false)

    const result = changePasswordSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: typeof errors = {}
      result.error.issues.forEach((err) => {
        const field = err.path[0] as keyof ChangePasswordFormData
        fieldErrors[field] = err.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    try {
      const { error } = await authClient.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
        revokeOtherSessions: false, // AC4 : ne pas déconnecter les autres sessions
      })

      if (error) {
        // AC5 : mot de passe actuel incorrect (INVALID_PASSWORD) ou autre erreur API
        const isInvalidPassword =
          error.status === 400 ||
          error.message?.toLowerCase().includes('invalid') ||
          error.message?.toLowerCase().includes('password')
        setServerError(
          isInvalidPassword
            ? 'Ancien mot de passe incorrect'
            : 'Une erreur est survenue. Réessayez.',
        )
        setIsLoading(false)
        return
      }

      // AC4 : succès
      setIsSuccess(true)
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch {
      setServerError('Une erreur inattendue est survenue. Réessayez.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Modifier le mot de passe</h2>
      <p className="mb-6 text-sm text-[#64748B]">
        Votre nouveau mot de passe doit contenir au moins 8 caractères.
      </p>

      {isSuccess && (
        <div className="mb-5 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700">
          Mot de passe mis à jour avec succès.
        </div>
      )}

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField
          htmlFor="currentPassword"
          label="Mot de passe actuel"
          error={errors.currentPassword}
        >
          <PasswordInput
            id="currentPassword"
            placeholder="Votre mot de passe actuel"
            value={formData.currentPassword}
            onChange={(e) => handleChange('currentPassword', e.target.value)}
            disabled={isLoading}
          />
        </FormField>

        <FormField htmlFor="newPassword" label="Nouveau mot de passe" error={errors.newPassword}>
          <PasswordInput
            id="newPassword"
            placeholder="Minimum 8 caractères"
            value={formData.newPassword}
            onChange={(e) => handleChange('newPassword', e.target.value)}
            disabled={isLoading}
          />
        </FormField>

        <FormField
          htmlFor="confirmPassword"
          label="Confirmer le nouveau mot de passe"
          error={errors.confirmPassword}
        >
          <PasswordInput
            id="confirmPassword"
            placeholder="Répétez le nouveau mot de passe"
            value={formData.confirmPassword}
            onChange={(e) => handleChange('confirmPassword', e.target.value)}
            disabled={isLoading}
          />
        </FormField>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-full bg-[#007AFF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
          >
            {isLoading ? 'Mise à jour...' : 'Mettre à jour'}
          </button>
        </div>
      </form>
    </div>
  )
}
