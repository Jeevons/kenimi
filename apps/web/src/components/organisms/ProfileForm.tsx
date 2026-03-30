'use client'

import { useState } from 'react'
import { FormField } from '@/components/molecules/FormField'

interface ProfileFormProps {
  initialFirstName: string
  initialLastName: string
  initialRppsNumber: string
}

export function ProfileForm({ initialFirstName, initialLastName, initialRppsNumber }: ProfileFormProps) {
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [rppsNumber, setRppsNumber] = useState(initialRppsNumber)
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setServerError(null)
    setIsSuccess(false)

    setIsLoading(true)
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/v1/auth/me`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ firstName, lastName, rppsNumber: rppsNumber || null }),
        }
      )
      if (!res.ok) {
        const error = await res.json().catch(() => null)
        throw new Error(error?.message || 'Erreur lors de la mise à jour')
      }
      setIsSuccess(true)
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Une erreur inattendue est survenue.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-gray-200/60 bg-white p-6 shadow-sm">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Informations personnelles</h2>
      <p className="mb-6 text-sm text-[#64748B]">
        Modifiez votre prénom, nom ou numéro RPPS.
      </p>

      {isSuccess && (
        <div className="mb-5 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700">
          Profil mis à jour avec succès.
        </div>
      )}

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField htmlFor="firstName" label="Prénom">
          <input
            id="firstName"
            type="text"
            value={firstName}
            onChange={(e) => { setFirstName(e.target.value); setIsSuccess(false) }}
            disabled={isLoading}
            maxLength={100}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60"
          />
        </FormField>

        <FormField htmlFor="lastName" label="Nom">
          <input
            id="lastName"
            type="text"
            value={lastName}
            onChange={(e) => { setLastName(e.target.value); setIsSuccess(false) }}
            disabled={isLoading}
            maxLength={100}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60"
          />
        </FormField>

        <FormField htmlFor="rppsNumber" label="Numéro RPPS (optionnel)">
          <input
            id="rppsNumber"
            type="text"
            value={rppsNumber}
            onChange={(e) => { setRppsNumber(e.target.value); setIsSuccess(false) }}
            disabled={isLoading}
            maxLength={20}
            placeholder="Ex : 10003456789"
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60"
          />
        </FormField>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-full bg-[#007AFF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
          >
            {isLoading ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </div>
  )
}
