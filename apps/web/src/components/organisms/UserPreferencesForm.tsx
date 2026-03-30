'use client'

import { useState } from 'react'
import { FormField } from '@/components/molecules/FormField'

interface UserPreferences {
  roundingStep?: 0.25 | 0.5 | 1.0 | 2.5
  defaultRER?: number
  weightUnit?: 'kg'
}

interface UserPreferencesFormProps {
  initialPreferences: UserPreferences
}

const ROUNDING_STEPS = [
  { value: 0.25, label: '0.25 kg' },
  { value: 0.5, label: '0.5 kg' },
  { value: 1.0, label: '1 kg' },
  { value: 2.5, label: '2.5 kg' },
] as const

export function UserPreferencesForm({ initialPreferences }: UserPreferencesFormProps) {
  const [roundingStep, setRoundingStep] = useState<0.25 | 0.5 | 1.0 | 2.5>(
    initialPreferences.roundingStep ?? 0.5
  )
  const [defaultRER, setDefaultRER] = useState<number>(initialPreferences.defaultRER ?? 5)
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setServerError(null)
    setIsSuccess(false)

    if (defaultRER < 0 || defaultRER > 10) {
      setServerError('Le RER par défaut doit être compris entre 0 et 10.')
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/v1/auth/me`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ preferences: { roundingStep, defaultRER, weightUnit: 'kg' } }),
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
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Préférences de calcul</h2>
      <p className="mb-6 text-sm text-[#64748B]">
        Personnalisez les paramètres de calcul pour vos sessions.
      </p>

      {isSuccess && (
        <div className="mb-5 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700">
          Préférences mises à jour avec succès.
        </div>
      )}

      {serverError && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField htmlFor="roundingStep" label="Pas d'arrondi">
          <select
            id="roundingStep"
            value={roundingStep}
            onChange={(e) => {
              setRoundingStep(parseFloat(e.target.value) as 0.25 | 0.5 | 1.0 | 2.5)
              setIsSuccess(false)
            }}
            disabled={isLoading}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60 bg-white"
          >
            {ROUNDING_STEPS.map((step) => (
              <option key={step.value} value={step.value}>
                {step.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField htmlFor="defaultRER" label="RER par défaut (0–10)">
          <input
            id="defaultRER"
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={defaultRER}
            onChange={(e) => { setDefaultRER(parseFloat(e.target.value)); setIsSuccess(false) }}
            disabled={isLoading}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60"
          />
        </FormField>

        <FormField htmlFor="weightUnit" label="Unité de poids">
          <input
            id="weightUnit"
            type="text"
            value="kg"
            disabled
            readOnly
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 bg-gray-50 outline-none cursor-not-allowed"
          />
        </FormField>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-full bg-[#007AFF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(0,122,255,0.30)] transition-all hover:bg-[#0066CC] hover:shadow-[0_4px_20px_rgba(0,122,255,0.40)] disabled:opacity-70"
          >
            {isLoading ? 'Enregistrement...' : 'Enregistrer les préférences'}
          </button>
        </div>
      </form>
    </div>
  )
}
