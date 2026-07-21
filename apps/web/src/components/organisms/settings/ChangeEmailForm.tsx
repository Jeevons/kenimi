'use client'

import { useState } from 'react'
import { FormField } from '@/components/molecules/forms/FormField'
import { PasswordInput } from '@/components/molecules/forms/PasswordInput'
import { inputBase } from '@/lib/design-tokens'
import { authClient } from '@/lib/auth-client'

interface ChangeEmailFormProps {
  currentEmail: string
}

export function ChangeEmailForm({ currentEmail }: ChangeEmailFormProps) {
  const [newEmail, setNewEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [sentEmail, setSentEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setServerError(null)
    setIsSuccess(false)

    if (!newEmail.trim()) {
      setServerError('Veuillez saisir un nouvel email.')
      return
    }
    if (!emailRegex.test(newEmail.trim())) {
      setServerError('Veuillez saisir une adresse email valide.')
      return
    }
    if (!currentPassword) {
      setServerError('Veuillez saisir votre mot de passe.')
      return
    }

    setIsLoading(true)
    try {
      // Vérification du mot de passe — rend aussi la session "fraîche" pour sensitiveSessionMiddleware
      const { error: signInError } = await authClient.signIn.email({
        email: currentEmail,
        password: currentPassword,
      })
      if (signInError) {
        setServerError('Mot de passe incorrect.')
        return
      }

      await authClient.changeEmail({
        newEmail,
        callbackURL: `${window.location.origin}/settings?emailChanged=true`,
      })
      setSentEmail(newEmail)
      setIsSuccess(true)
      setNewEmail('')
      setCurrentPassword('')
    } catch {
      setServerError('Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <p className="mb-6 min-w-0 max-w-full break-words text-sm text-[#64748B]">
        Email actuel : <span className="font-medium text-gray-700">{currentEmail}</span>
      </p>

      {isSuccess && (
        <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
          Un email de vérification a été envoyé à {sentEmail || 'votre nouvelle adresse'}. Votre email actuel reste actif jusqu&apos;à validation.
        </div>
      )}

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField htmlFor="newEmail" label="Nouvel email">
          <input
            id="newEmail"
            type="email"
            value={newEmail}
            onChange={(e) => { setNewEmail(e.target.value); setIsSuccess(false) }}
            disabled={isLoading}
            placeholder="nouvelle@adresse.fr"
            className={inputBase}
          />
        </FormField>

        <FormField htmlFor="currentPassword" label="Mot de passe actuel">
          <PasswordInput
            id="currentPassword"
            value={currentPassword}
            onChange={(e) => { setCurrentPassword(e.target.value); setServerError(null) }}
            disabled={isLoading}
            placeholder="••••••••"
          />
        </FormField>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-full bg-[#007AFF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
          >
            {isLoading ? 'Vérification...' : 'Envoyer la vérification'}
          </button>
        </div>
      </form>
    </>
  )
}

