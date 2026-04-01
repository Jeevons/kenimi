'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import { FormField } from '@/components/molecules/forms/FormField'
import { API_URL } from '@/lib/api-url'
import { glassFormPanel, inputBase } from '@/lib/design-tokens'
import { cn } from '@/lib/utils'

const genderValues = ['male', 'female', 'other', 'not_specified'] as const

const createPatientSchema = z.object({
  firstName: z.string().min(1, 'Prénom requis').max(100),
  lastName: z.string().min(1, 'Nom requis').max(100),
  dateOfBirth: z.string().optional(),
  gender: z.union([z.literal(''), z.enum(genderValues)]),
  email: z.union([z.literal(''), z.email('Email invalide')]),
  phone: z.string().max(30).optional().or(z.literal('')),
  pathology: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
  assignedToUserId: z.union([z.literal(''), z.uuid()]),
})

type CreatePatientForm = z.infer<typeof createPatientSchema>

export interface AddPatientDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentUserId: string
  onCreated: (patientId: string) => void
}

function bodyFromForm(values: CreatePatientForm): Record<string, unknown> {
  const body: Record<string, unknown> = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
  }
  if (values.dateOfBirth?.trim()) body.dateOfBirth = values.dateOfBirth.trim()
  if (values.gender) body.gender = values.gender
  if (values.email?.trim()) body.email = values.email.trim().toLowerCase()
  if (values.phone?.trim()) body.phone = values.phone.trim()
  if (values.pathology?.trim()) body.pathology = values.pathology.trim()
  if (values.notes?.trim()) body.notes = values.notes.trim()
  if (values.assignedToUserId && values.assignedToUserId !== '') {
    body.assignedToUserId = values.assignedToUserId
  }
  return body
}

export function AddPatientDialog({
  open,
  onOpenChange,
  currentUserId,
  onCreated,
}: AddPatientDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<CreatePatientForm>({
    resolver: zodResolver(createPatientSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      email: '',
      phone: '',
      pathology: '',
      notes: '',
      assignedToUserId: '',
    },
  })

  if (!open) return null

  const submit = form.handleSubmit(async (values) => {
    setServerError(null)
    try {
      const res = await fetch(`${API_URL}/api/v1/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(bodyFromForm(values)),
      })
      if (res.status === 409) {
        setServerError('Un patient avec cet e-mail existe déjà pour ce cabinet.')
        return
      }
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        setServerError(
          typeof err?.message === 'string' ? err.message : 'Création impossible.'
        )
        return
      }
      const data: unknown = await res.json()
      const id =
        data && typeof data === 'object' && 'id' in data
          ? String((data as { id: unknown }).id)
          : ''
      if (!id) {
        setServerError('Réponse API inattendue.')
        return
      }
      form.reset()
      onOpenChange(false)
      onCreated(id)
    } catch {
      setServerError('Erreur réseau. Réessayez.')
    }
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-patient-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        aria-label="Fermer"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          'relative z-10 w-full max-w-lg p-6 shadow-xl',
          glassFormPanel
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="add-patient-title" className="text-lg font-semibold text-gray-900">
              Ajouter un patient
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Prénom et nom obligatoires. Les autres champs sont optionnels.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-1 text-gray-400 transition-colors hover:bg-black/5 hover:text-gray-700"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {serverError && (
          <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
            {serverError}
          </div>
        )}

        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField htmlFor="ap-firstName" label="Prénom *">
              <input
                id="ap-firstName"
                {...form.register('firstName')}
                className={inputBase}
                maxLength={100}
                autoComplete="given-name"
              />
              {form.formState.errors.firstName && (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.firstName.message}
                </p>
              )}
            </FormField>
            <FormField htmlFor="ap-lastName" label="Nom *">
              <input
                id="ap-lastName"
                {...form.register('lastName')}
                className={inputBase}
                maxLength={100}
                autoComplete="family-name"
              />
              {form.formState.errors.lastName && (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.lastName.message}
                </p>
              )}
            </FormField>
          </div>

          <FormField htmlFor="ap-dob" label="Date de naissance">
            <input
              id="ap-dob"
              type="date"
              {...form.register('dateOfBirth')}
              className={inputBase}
            />
          </FormField>

          <FormField htmlFor="ap-gender" label="Genre">
            <select id="ap-gender" {...form.register('gender')} className={inputBase}>
              <option value="">—</option>
              <option value="male">Homme</option>
              <option value="female">Femme</option>
              <option value="other">Autre</option>
              <option value="not_specified">Non précisé</option>
            </select>
          </FormField>

          <FormField htmlFor="ap-email" label="E-mail">
            <input
              id="ap-email"
              type="email"
              {...form.register('email')}
              className={inputBase}
              autoComplete="email"
            />
            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.email.message}
              </p>
            )}
          </FormField>

          <FormField htmlFor="ap-phone" label="Téléphone">
            <input
              id="ap-phone"
              type="tel"
              {...form.register('phone')}
              className={inputBase}
              maxLength={30}
            />
          </FormField>

          <FormField htmlFor="ap-pathology" label="Pathologie">
            <textarea
              id="ap-pathology"
              {...form.register('pathology')}
              rows={2}
              className={cn(inputBase, 'resize-y min-h-[4rem]')}
            />
          </FormField>

          <FormField htmlFor="ap-notes" label="Notes">
            <textarea
              id="ap-notes"
              {...form.register('notes')}
              rows={2}
              className={cn(inputBase, 'resize-y min-h-[4rem]')}
            />
          </FormField>

          <FormField
            htmlFor="ap-assign"
            label="Kiné référent (optionnel — vide ou vous-même)"
          >
            <select
              id="ap-assign"
              {...form.register('assignedToUserId')}
              className={inputBase}
            >
              <option value="">— Aucun —</option>
              <option value={currentUserId}>Moi (mon portefeuille)</option>
            </select>
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="rounded-xl bg-[#007AFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0066CC] disabled:opacity-60"
            >
              {form.formState.isSubmitting ? 'Création…' : 'Créer le patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
