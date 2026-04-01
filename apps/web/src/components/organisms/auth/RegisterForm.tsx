'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { FormField } from '@/components/molecules/forms/FormField'
import { PasswordInput } from '@/components/molecules/forms/PasswordInput'
import { inputBase } from '@/lib/design-tokens' // utilisé pour les champs texte/email
import { authClient, signUp } from '@/lib/auth-client'
import { prepareEmailVerification } from '@/app/(auth)/verify-email/actions'

const registerSchema = z
  .object({
    firstName: z.string().min(1, 'Prénom requis'),
    lastName: z.string().min(1, 'Nom requis'),
    email: z.email('Email invalide'),
    password: z.string().min(8, 'Minimum 8 caractères'),
    confirmPassword: z.string(),
    cgu: z.boolean().refine((v) => v === true, 'Vous devez accepter les CGU'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

type RegisterFormData = z.infer<typeof registerSchema>

interface RegisterFormProps {
  onSuccess?: (email: string) => void
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const router = useRouter()
  const [errors, setErrors] = useState<Partial<Record<keyof RegisterFormData, string>>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<RegisterFormData>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    cgu: false,
  })

  const handleChange = (field: keyof RegisterFormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError(null)

    const result = registerSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: typeof errors = {}
      result.error.issues.forEach((err) => {
        const field = err.path[0] as keyof RegisterFormData
        fieldErrors[field] = err.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    try {
      // Vérifier si l'email est déjà pris avant le signup
      const apiUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'
      const checkRes = await fetch(
        `${apiUrl}/api/v1/auth/email-available?email=${encodeURIComponent(formData.email)}`,
      )
      if (checkRes.status === 503) {
        // Base temporairement indisponible — on laisse Better Auth gérer
      } else if (!checkRes.ok) {
        throw new Error('Email check failed')
      } else {
        const { available } = await checkRes.json() as { available: boolean }
        if (!available) {
          setServerError('EMAIL_TAKEN')
          setIsLoading(false)
          return
        }
      }

      const result = await signUp.email({
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        password: formData.password,
      })

      const { error } = result

      if (error) {
        const msg = error.message?.toLowerCase() ?? ''
        const isEmailTaken =
          error.status === 422 ||
          msg.includes('already exists') ||
          msg.includes('user already') ||
          msg.includes('email')

        if (isEmailTaken) {
          setServerError('EMAIL_TAKEN')
        } else {
          setServerError(error.message ?? 'Une erreur est survenue.')
        }
        return
      }

      // UX : On déclenche l'envoi de l'OTP immédiatement après l'inscription
      // et on prépare le cookie sécurisé.
      await Promise.all([
        authClient.emailOtp.sendVerificationOtp({
          email: formData.email,
          type: 'email-verification',
        }),
        prepareEmailVerification(formData.email),
      ])

      if (onSuccess) {
        onSuccess(formData.email)
      } else {
        router.push('/dashboard')
      }
    } catch {
      setServerError('Une erreur inattendue est survenue. Réessayez.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Créer votre compte</h1>
      <p className="mb-7 text-sm text-[#64748B]">
        Gérez votre cabinet kiné simplement, dès aujourd&apos;hui.
      </p>

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600">
          {serverError === 'EMAIL_TAKEN' ? (
            <>
              Un compte existe déjà avec cette adresse.{' '}
              <a href="/login" className="font-semibold underline underline-offset-2">
                Se connecter
              </a>
            </>
          ) : (
            serverError
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField htmlFor="firstName" label="Prénom *" error={errors.firstName}>
            <input
              id="firstName"
              type="text"
              placeholder="Marie"
              value={formData.firstName}
              onChange={(e) => handleChange('firstName', e.target.value)}
              className={inputBase}
              disabled={isLoading}
            />
          </FormField>
          <FormField htmlFor="lastName" label="Nom *" error={errors.lastName}>
            <input
              id="lastName"
              type="text"
              placeholder="Dupont"
              value={formData.lastName}
              onChange={(e) => handleChange('lastName', e.target.value)}
              className={inputBase}
              disabled={isLoading}
            />
          </FormField>
        </div>

        <FormField htmlFor="email" label="Email professionnel *" error={errors.email}>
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

        <FormField htmlFor="password" label="Mot de passe *" error={errors.password}>
          <PasswordInput
            id="password"
            placeholder="8 caractères minimum"
            value={formData.password}
            onChange={(e) => handleChange('password', e.target.value)}
            disabled={isLoading}
          />
        </FormField>

        <FormField
          htmlFor="confirmPassword"
          label="Confirmer le mot de passe *"
          error={errors.confirmPassword}
        >
          <PasswordInput
            id="confirmPassword"
            placeholder="Répétez votre mot de passe"
            value={formData.confirmPassword}
            onChange={(e) => handleChange('confirmPassword', e.target.value)}
            disabled={isLoading}
          />
        </FormField>

        <div className="space-y-1 pt-1">
          <div className="flex items-start gap-3">
            <input
              id="cgu"
              type="checkbox"
              checked={formData.cgu}
              onChange={(e) => handleChange('cgu', e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#007AFF]"
              disabled={isLoading}
            />
            <label htmlFor="cgu" className="text-sm text-[#64748B]">
              J&apos;accepte les{' '}
              <a
                href="/cgu"
                target="_blank"
                className="font-semibold text-[#007AFF] hover:underline"
              >
                conditions générales d&apos;utilisation
              </a>
            </label>
          </div>
          {errors.cgu && <p className="text-xs text-red-500">{errors.cgu}</p>}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-1 w-full rounded-full bg-[#007AFF] py-3 font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
        >
          {isLoading ? 'Création du compte...' : 'Créer mon compte'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        Déjà un compte ?{' '}
        <a href="/login" className="font-semibold text-[#007AFF] hover:underline">
          Se connecter
        </a>
      </p>
    </>
  )
}

