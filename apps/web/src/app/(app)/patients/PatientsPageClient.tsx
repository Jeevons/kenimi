'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowDownAZ,
  ArrowDownZA,
  ChevronLeft,
  ChevronRight,
  Search,
  UserPlus,
} from 'lucide-react'
import { PatientTable, PatientTableSkeleton } from '@/components/organisms/PatientTable'
import { API_URL } from '@/lib/api-url'
import { glassFormPanel } from '@/lib/design-tokens'
import type { PatientsListResponse } from '@/lib/patients-types'
import { cn } from '@/lib/utils'
import { AddPatientDialog } from './AddPatientDialog'

type ArchiveFilter = 'active' | 'archived' | 'all'
type PortfolioFilter = 'all' | 'mine'

export interface PatientsPageClientProps {
  currentUserId: string
}

export function PatientsPageClient({ currentUserId }: PatientsPageClientProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [archive, setArchive] = useState<ArchiveFilter>('active')
  const [portfolio, setPortfolio] = useState<PortfolioFilter>('all')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<PatientsListResponse | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const params = new URLSearchParams()
        params.set('page', String(page))
        params.set('limit', '20')
        if (debouncedSearch) params.set('search', debouncedSearch)
        params.set('archive', archive)
        if (portfolio === 'mine') params.set('assignedToUserId', currentUserId)
        params.set('sortBy', 'lastName')
        params.set('sortOrder', sortOrder)
        const res = await fetch(
          `${API_URL}/api/v1/patients?${params.toString()}`,
          { credentials: 'include' }
        )
        if (!res.ok) {
          throw new Error('Impossible de charger la liste des patients.')
        }
        const json: unknown = await res.json()
        if (cancelled) return
        if (!json || typeof json !== 'object' || !('data' in json)) {
          throw new Error('Réponse invalide.')
        }
        setData(json as PatientsListResponse)
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Erreur inconnue.')
          setData(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [
    page,
    debouncedSearch,
    archive,
    portfolio,
    sortOrder,
    currentUserId,
  ])

  const toggleSort = useCallback(() => {
    setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
  }, [])

  const onCreated = useCallback(
    (patientId: string) => {
      router.push(`/patients/${patientId}`)
    },
    [router]
  )

  const pagination = data?.pagination
  const canPrev = page > 1
  const canNext = pagination ? page < pagination.totalPages : false

  return (
    <main className="h-full min-w-0 w-full overflow-y-auto overflow-x-hidden bg-[#F9FAFB]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Patients
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Dossiers du cabinet — recherche, filtres et portefeuille.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#007AFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0066CC] active:scale-[0.98]"
          >
            <UserPlus className="h-4 w-4" />
            Ajouter un patient
          </button>
        </div>

        <div className={cn('mb-6 space-y-4 p-4 sm:p-5', glassFormPanel)}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              placeholder="Rechercher par prénom, nom ou pathologie…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-xl border border-gray-200/80 bg-white/70 py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#007AFF]/40 focus:outline-none focus:ring-2 focus:ring-[#007AFF]/15"
              aria-label="Recherche patients"
            />
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
            <div className="flex flex-wrap gap-2">
              <span className="mr-1 self-center text-xs font-medium uppercase tracking-wide text-gray-500">
                Dossier
              </span>
              {(
                [
                  { v: 'active' as const, label: 'Actifs' },
                  { v: 'archived' as const, label: 'Archivés' },
                  { v: 'all' as const, label: 'Tous' },
                ] as const
              ).map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setArchive(v)
                    setPage(1)
                  }}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors',
                    archive === v
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white/60 text-gray-600 hover:border-gray-300'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="hidden h-6 w-px bg-gray-200 lg:block" aria-hidden />

            <div className="flex flex-wrap gap-2">
              <span className="mr-1 self-center text-xs font-medium uppercase tracking-wide text-gray-500">
                Référent
              </span>
              <button
                type="button"
                onClick={() => {
                  setPortfolio('all')
                  setPage(1)
                }}
                className={cn(
                  'rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors',
                  portfolio === 'all'
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-gray-200 bg-white/60 text-gray-600 hover:border-gray-300'
                )}
              >
                Tous les kinés
              </button>
              <button
                type="button"
                onClick={() => {
                  setPortfolio('mine')
                  setPage(1)
                }}
                className={cn(
                  'rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors',
                  portfolio === 'mine'
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-gray-200 bg-white/60 text-gray-600 hover:border-gray-300'
                )}
              >
                Mon portefeuille
              </button>
            </div>

            <div className="flex flex-1 justify-end">
              <button
                type="button"
                onClick={toggleSort}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white/70 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300"
                title="Inverser l’ordre du tri par nom"
              >
                {sortOrder === 'asc' ? (
                  <ArrowDownAZ className="h-4 w-4 text-blue-600" />
                ) : (
                  <ArrowDownZA className="h-4 w-4 text-blue-600" />
                )}
                Tri par nom ({sortOrder === 'asc' ? 'A → Z' : 'Z → A'})
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <PatientTableSkeleton rows={6} />
        ) : (
          <PatientTable
            patients={data?.data ?? []}
            emptyMessage={
              debouncedSearch
                ? 'Aucun résultat pour cette recherche.'
                : 'Aucun patient pour l’instant. Ajoutez-en un avec le bouton ci-dessus.'
            }
          />
        )}

        {pagination && pagination.total > 0 && (
          <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-gray-500">
              {pagination.total} patient{pagination.total > 1 ? 's' : ''} — page{' '}
              {pagination.page} / {pagination.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canPrev || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Précédent
              </button>
              <button
                type="button"
                disabled={!canNext || loading}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <AddPatientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        currentUserId={currentUserId}
        onCreated={onCreated}
      />
    </main>
  )
}
