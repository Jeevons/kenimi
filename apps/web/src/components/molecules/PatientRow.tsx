'use client'

import Link from 'next/link'
import type { PatientListItem } from '@/lib/patients-types'
import { cn } from '@/lib/utils'

function computeAge(dateOfBirth: string): number {
  const b = new Date(dateOfBirth + 'T12:00:00')
  const t = new Date()
  let age = t.getFullYear() - b.getFullYear()
  const m = t.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && t.getDate() < b.getDate())) age -= 1
  return age
}

function pathologyPreview(pathology: string | null): string {
  if (!pathology) return '—'
  const t = pathology.trim()
  if (t.length <= 50) return t
  return `${t.slice(0, 50)}…`
}

function formatLastSession(date: string | null, exercise: string | null): string {
  if (!date) return '—'
  const d = new Date(date + 'T12:00:00')
  const label = d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  if (exercise) return `${label} · ${exercise}`
  return label
}

export interface PatientRowProps {
  patient: PatientListItem
  className?: string
}

export function PatientRow({ patient, className }: PatientRowProps) {
  const fullName = `${patient.firstName} ${patient.lastName}`.trim()
  const age =
    patient.dateOfBirth != null && patient.dateOfBirth !== ''
      ? String(computeAge(patient.dateOfBirth))
      : null

  return (
    <tr
      className={cn(
        'border-b border-gray-100/80 transition-colors hover:bg-white/60',
        className
      )}
    >
      <td className="whitespace-nowrap px-4 py-3">
        <Link
          href={`/patients/${patient.id}`}
          className="font-medium text-gray-900 underline-offset-2 hover:text-blue-600 hover:underline"
        >
          {fullName}
        </Link>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-gray-600">{age ?? '—'}</td>
      <td className="max-w-[14rem] truncate px-4 py-3 text-gray-600">
        {pathologyPreview(patient.pathology)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-gray-600">
        {formatLastSession(patient.lastSessionDate, patient.lastSessionExercise)}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-center text-gray-600">
        {patient.totalSessions}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-right">
        <Link
          href={`/patients/${patient.id}`}
          className="inline-flex rounded-lg px-2 py-1 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50"
        >
          Voir
        </Link>
      </td>
    </tr>
  )
}
