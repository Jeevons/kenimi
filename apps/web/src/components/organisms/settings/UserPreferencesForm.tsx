'use client'

import { useState } from 'react'
import { FormField } from '@/components/molecules/forms/FormField'
import { Select } from '@/components/atoms/Select'
import { API_URL } from '@/lib/api-url'

interface UserPreferences {
  roundingStep?: 0.25 | 0.5 | 1.0 | 2.5
  defaultRER?: number
  weightUnit?: 'kg'
}

interface UserPreferencesFormProps {
  initialPreferences: UserPreferences
}

const ROUNDING_STEPS: { value: number; label: string }[] = [
  { value: 0.25, label: '0.25 kg' },
  { value: 0.5, label: '0.5 kg' },
  { value: 1.0, label: '1 kg' },
  { value: 2.5, label: '2.5 kg' },
]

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

    if (isNaN(defaultRER) || defaultRER < 0 || defaultRER > 10) {
      setServerError('Le RER par défaut doit être compris entre 0 et 10.')
      return
    }

    setIsLoading(true)
    try {
      const res = await fetch(
        `${API_URL}/api/v1/auth/me`,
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
    <>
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
          <Select
            id="roundingStep"
            value={roundingStep}
            onChange={(v) => {
              setRoundingStep(v as 0.25 | 0.5 | 1.0 | 2.5)
              setIsSuccess(false)
            }}
            options={ROUNDING_STEPS}
            disabled={isLoading}
          />
        </FormField>

        <FormField htmlFor="defaultRER" label="RER par défaut (0–10)">
          <input
            id="defaultRER"
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={defaultRER}
            onChange={(e) => {
              const val = parseFloat(e.target.value)
              if (!isNaN(val)) { setDefaultRER(val); setIsSuccess(false) }
            }}
            disabled={isLoading}
            className="w-full min-w-0 max-w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 disabled:opacity-60"
          />
        </FormField>

        <FormField htmlFor="weightUnit" label="Unité de poids">
          <input
            id="weightUnit"
            type="text"
            value="kg"
            disabled
            readOnly
            className="w-full min-w-0 max-w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 bg-gray-50 outline-none cursor-not-allowed"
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
    </>
  )
}

