'use client'

import { useState } from 'react'
import Link from 'next/link'
import { z } from 'zod'
import { FormField } from '@/components/molecules/forms/FormField'
import { inputBase } from '@/lib/design-tokens'
import { authClient } from '@/lib/auth-client'

const forgotPasswordSchema = z.object({
  email: z.email('Email invalide'),
})

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

export function ForgotPasswordForm() {
  const [formData, setFormData] = useState<ForgotPasswordFormData>({ email: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof ForgotPasswordFormData, string>>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleChange = (field: keyof ForgotPasswordFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const result = forgotPasswordSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: typeof errors = {}
      result.error.issues.forEach((err) => {
        const field = err.path[0] as keyof ForgotPasswordFormData
        fieldErrors[field] = err.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin
      await authClient.requestPasswordReset({
        email: formData.email,
        redirectTo: `${appUrl}/reset-password`,
      })
    } catch {
      // Intentionnel : on affiche toujours le message de succès (anti-user-enumeration)
    } finally {
      setIsLoading(false)
      // Toujours afficher le message de succès, qu'il y ait un compte ou non (AC1)
      setIsSubmitted(true)
    }
  }

  if (isSubmitted) {
    return (
      <>
        <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Email envoyé</h1>
        <p className="mb-7 text-sm text-[#64748B]">
          Si un compte existe pour cet email, vous recevrez un lien de réinitialisation dans quelques minutes.
        </p>
        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
          Vérifiez votre boîte de réception et vos spams.
        </div>
        <div className="space-y-3 text-center text-sm text-[#64748B]">
          <p>
            <button
              type="button"
              onClick={() => setIsSubmitted(false)}
              className="font-semibold text-[#007AFF] hover:underline"
            >
              Essayer une autre adresse
            </button>
          </p>
          <p>
            <Link href="/login" className="font-semibold text-[#007AFF] hover:underline">
              Retour à la connexion
            </Link>
          </p>
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Mot de passe oublié ?</h1>
      <p className="mb-7 text-sm text-[#64748B]">
        Saisissez votre email pour recevoir un lien de réinitialisation.
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField htmlFor="email" label="Email professionnel" error={errors.email}>
          <input
            id="email"
            type="email"
            placeholder="marie.dupont@cabinet.fr"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className={inputBase}
            disabled={isLoading}
          />
        </FormField>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-4 w-full rounded-full bg-[#007AFF] py-3 font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
        >
          {isLoading ? 'Envoi en cours...' : 'Envoyer le lien'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        <Link href="/login" className="font-semibold text-[#007AFF] hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </>
  )
}

