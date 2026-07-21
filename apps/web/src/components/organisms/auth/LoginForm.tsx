'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { z } from 'zod'
import { FormField } from '@/components/molecules/forms/FormField'
import { PasswordInput } from '@/components/molecules/forms/PasswordInput'
import { inputBase } from '@/lib/design-tokens'
import { authClient } from '@/lib/auth-client'
import { prepareEmailVerification } from '@/app/(auth)/verify-email/actions'

const loginSchema = z.object({
  email: z.email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [errors, setErrors] = useState<Partial<Record<keyof LoginFormData, string>>>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  })

  const rawCallbackUrl = searchParams.get('callbackUrl') ?? '/dashboard'
  const callbackUrl = rawCallbackUrl.startsWith('/') ? rawCallbackUrl : '/dashboard'

  const handleChange = (field: keyof LoginFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setServerError(null)

    const result = loginSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: typeof errors = {}
      result.error.issues.forEach((err) => {
        const field = err.path[0] as keyof LoginFormData
        fieldErrors[field] = err.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    try {
      const { error } = await authClient.signIn.email({
        email: formData.email,
        password: formData.password,
      })

      if (error) {
        if (error.status === 429) {
          setServerError('Trop de tentatives. Réessayez dans 30 minutes.')
        } else {
          setServerError('Email ou mot de passe incorrect')
        }
        setIsLoading(false)
        return
      }

      // On récupère la session pour vérifier l'état de l'email
      const session = await authClient.getSession()
      const user = session.data?.user
      const orgId =
        session.data?.session?.activeOrganizationId ??
        (await authClient.organization.list()).data?.[0]?.id

      if (orgId) {
        await authClient.organization.setActive({ organizationId: orgId })
      }

      // UX : Si l'email n'est pas vérifié, on déclenche l'envoi d'un nouveau code 
      // UNE SEULE FOIS ici, avant la redirection.
      if (user && !user.emailVerified) {
        await Promise.all([
          authClient.emailOtp.sendVerificationOtp({
            email: user.email,
            type: 'email-verification',
          }),
          prepareEmailVerification(user.email),
        ])
      }

      router.push(callbackUrl)
    } catch {
      setServerError('Une erreur inattendue est survenue. Réessayez.')
      setIsLoading(false)
    }
  }

  return (
    <>
      <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Bienvenue</h1>
      <p className="mb-7 text-sm text-[#64748B]">
        Connectez-vous pour accéder à votre cabinet kiné.
      </p>

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-600">
          {serverError}
        </div>
      )}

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

        <div className="relative">
          <FormField htmlFor="password" label="Mot de passe" error={errors.password}>
            <PasswordInput
              id="password"
              placeholder="Votre mot de passe"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              disabled={isLoading}
            />
          </FormField>
          
          <div className="absolute right-0 top-0 pt-0.5">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#007AFF] hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-4 w-full rounded-full bg-[#007AFF] py-3 font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
        >
          {isLoading ? 'Connexion...' : 'Se connecter'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        Pas encore de compte ?{' '}
        <Link href="/register" className="font-semibold text-[#007AFF] hover:underline">
          Créer un compte
        </Link>
      </p>
    </>
  )
}

