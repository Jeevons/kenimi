'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { z } from 'zod'
import { FormField } from '@/components/molecules/forms/FormField'
import { PasswordInput } from '@/components/molecules/forms/PasswordInput'
import { authClient } from '@/lib/auth-client'

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z.string().min(1, 'Confirmez votre mot de passe'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

export function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [formData, setFormData] = useState<ResetPasswordFormData>({
    newPassword: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof ResetPasswordFormData, string>>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // AC3 : token absent → afficher erreur directement (après tous les hooks)
  if (!token) {
    return (
      <>
        <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Lien invalide</h1>
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          Ce lien est invalide ou expiré.
        </div>
        <p className="text-center text-sm text-[#64748B]">
          <Link href="/forgot-password" className="font-semibold text-[#007AFF] hover:underline">
            Redemander un email de réinitialisation
          </Link>
        </p>
      </>
    )
  }

  const handleChange = (field: keyof ResetPasswordFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError(null)

    const result = resetPasswordSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: typeof errors = {}
      result.error.issues.forEach((err) => {
        const field = err.path[0] as keyof ResetPasswordFormData
        fieldErrors[field] = err.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    try {
      const { error } = await authClient.resetPassword({
        newPassword: formData.newPassword,
        token,
      })

      if (error) {
        // AC3 : token expiré ou déjà utilisé
        setServerError('Ce lien est invalide ou expiré.')
        setIsLoading(false)
        return
      }

      // AC2 : succès → redirect /login
      router.push('/login?passwordReset=true')
    } catch {
      setServerError('Une erreur inattendue est survenue. Réessayez.')
      setIsLoading(false)
    }
  }

  return (
    <>
      <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Nouveau mot de passe</h1>
      <p className="mb-7 text-sm text-[#64748B]">
        Choisissez un nouveau mot de passe d'au moins 8 caractères.
      </p>

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600">
          {serverError}{' '}
          {serverError.includes('invalide') && (
            <Link href="/forgot-password" className="font-semibold underline">
              Redemander un email
            </Link>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
          label="Confirmer le mot de passe"
          error={errors.confirmPassword}
        >
          <PasswordInput
            id="confirmPassword"
            placeholder="Répétez le mot de passe"
            value={formData.confirmPassword}
            onChange={(e) => handleChange('confirmPassword', e.target.value)}
            disabled={isLoading}
          />
        </FormField>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-4 w-full rounded-full bg-[#007AFF] py-3 font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
        >
          {isLoading ? 'Mise à jour...' : 'Enregistrer le mot de passe'}
        </button>
      </form>
    </>
  )
}

