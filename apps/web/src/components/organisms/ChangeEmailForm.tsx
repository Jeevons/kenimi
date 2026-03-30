'use client'

import { useState } from 'react'
import { FormField } from '@/components/molecules/FormField'
import { authClient } from '@/lib/auth-client'

interface ChangeEmailFormProps {
  currentEmail: string
}

export function ChangeEmailForm({ currentEmail }: ChangeEmailFormProps) {
  const [newEmail, setNewEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setServerError(null)
    setIsSuccess(false)

    if (!newEmail.trim()) {
      setServerError('Veuillez saisir un nouvel email.')
      return
    }

    setIsLoading(true)
    try {
      const { error } = await authClient.changeEmail({
        newEmail,
        callbackURL: `${window.location.origin}/settings/profile?emailChanged=true`,
      })

      if (error) {
        setServerError('Une erreur est survenue. Réessayez.')
        return
      }

      setIsSuccess(true)
      setNewEmail('')
    } catch {
      setServerError('Une erreur inattendue est survenue. Réessayez.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Changer l'adresse email</h2>
      <p className="mb-6 text-sm text-[#64748B]">
        Email actuel : <span className="font-medium text-gray-700">{currentEmail}</span>
      </p>

      {isSuccess && (
        <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
          Un email de vérification a été envoyé à {newEmail || 'votre nouvelle adresse'}. Votre email actuel reste actif jusqu&apos;à validation.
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
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60"
          />
        </FormField>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-full bg-[#007AFF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
          >
            {isLoading ? 'Envoi en cours...' : 'Envoyer la vérification'}
          </button>
        </div>
      </form>
    </div>
  )
}
