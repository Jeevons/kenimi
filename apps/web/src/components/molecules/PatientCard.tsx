'use client'

import Link from 'next/link'
import { CalendarDays, ChevronRight, Layers, Stethoscope } from 'lucide-react'
import type { PatientListItem } from '@/lib/patients-types'
import { cn } from '@/lib/utils'

// --- FONCTIONS UTILITAIRES ---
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
  if (t.length <= 70) return t
  return `${t.slice(0, 70)}…`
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

function shortId(id: string): string {
  const t = (id ?? '').trim()
  if (!t) return '—'
  return t.length <= 8 ? t : t.slice(-6).toUpperCase()
}

export interface PatientCardProps {
  patient: PatientListItem
  className?: string
}

export function PatientCard({ patient, className }: PatientCardProps) {
  const fullName = `${patient.firstName} ${patient.lastName}`.trim()
  const age = patient.dateOfBirth ? computeAge(patient.dateOfBirth) : null
  const lastSessionLabel = formatLastSession(patient.lastSessionDate, patient.lastSessionExercise)

  return (
    <Link
      href={`/patients/${patient.id}`}
      className={cn(
        'group block rounded-3xl border border-gray-200/70 bg-white/70 p-4 shadow-[0_1px_12px_rgba(0,0,0,0.05)] backdrop-blur-sm transition-all hover:border-gray-200 hover:bg-white/85 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#007AFF]/15 md:p-6',
        className
      )}
    >
      {/* CONTAINER PRINCIPAL : Grille de 12 colonnes sur desktop.
          Cela garantit que chaque section commence AU MÊME ENDROIT sur chaque ligne.
      */}
      <div className="flex flex-col gap-6 md:grid md:grid-cols-12 md:items-center md:gap-4">
        
        {/* SECTION 1: PROFIL & NOM (Prend 3 colonnes sur 12) */}
        <div className="min-w-0 md:col-span-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={cn(
              'truncate text-lg font-bold tracking-tight',
              patient.isArchived ? 'text-gray-500' : 'text-gray-900'
            )}>
              {fullName || 'Sans nom'}
            </h3>
            <span className="inline-flex shrink-0 items-center rounded-full bg-[#EEF5FF] px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB]">
              {age ? `${age} ans` : '—'}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs font-medium text-gray-500">
            <span>ID <span className="font-mono text-gray-400">{shortId(patient.id)}</span></span>
            {patient.isArchived && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] uppercase tracking-wider text-gray-600">
                Archivé
              </span>
            )}
          </div>
        </div>

        {/* SECTION 2: INFOS MÉDICALES (Prend 7 colonnes sur 12) */}
        {/* Le border-t ne s'affiche que sur mobile */}
        <div className="grid grid-cols-1 gap-y-4 gap-x-8 border-t border-gray-100 pt-5 sm:grid-cols-2 md:col-span-7 md:flex md:border-none md:pt-0 lg:gap-12">
          
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Diagnostic</p>
            <div className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-gray-700">
              <Stethoscope className="h-4 w-4 shrink-0 text-gray-400" />
              <span className="line-clamp-1">{pathologyPreview(patient.pathology)}</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Dernière session</p>
            <div className="mt-1.5 flex items-start gap-2 text-sm font-semibold text-gray-700">
              <CalendarDays className="h-4 w-4 shrink-0 text-gray-400" />
              <span className="truncate">{lastSessionLabel}</span>
            </div>
          </div>

          <div className="min-w-0 hidden lg:block lg:w-20">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Sessions</p>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Layers className="h-4 w-4 shrink-0 text-gray-400" />
              <span>{patient.totalSessions}</span>
            </div>
          </div>
        </div>

        {/* SECTION 3: ACTION (Prend les 2 colonnes restantes) */}
        <div className="flex md:col-span-2 justify-end">
          <div className="flex items-center justify-center gap-2 rounded-xl bg-gray-50 px-4 py-3 text-sm font-bold text-gray-900 transition-all hover:bg-[#007AFF] hover:text-white md:w-full md:max-w-[110px] md:py-2 md:bg-transparent md:border md:border-gray-200/80 lg:max-w-none lg:w-auto">
            <span>Dossier</span>
            <ChevronRight className="h-4 w-4" />
          </div>
        </div>

      </div>
    </Link>
  )
}