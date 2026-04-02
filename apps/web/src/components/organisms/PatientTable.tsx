'use client'

import type { PatientListItem } from '@/lib/patients-types'
import { PatientCard } from '@/components/molecules/PatientCard'
import { cn } from '@/lib/utils'

export function PatientTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-gray-200/70 bg-white/60 p-4 shadow-[0_1px_6px_rgba(0,0,0,0.04)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="h-5 w-44 animate-pulse rounded bg-gray-200/70" />
              <div className="mt-2 h-4 w-24 animate-pulse rounded bg-gray-100" />
            </div>
            <div className="h-9 w-16 animate-pulse rounded-xl bg-gray-100" />
          </div>
          <div className="mt-4 space-y-3">
            <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

export interface PatientTableProps {
  patients: PatientListItem[]
  emptyMessage?: string
  className?: string
}

export function PatientTable({
  patients,
  emptyMessage = 'Aucun patient ne correspond à ces critères.',
  className,
}: PatientTableProps) {
  if (patients.length === 0) {
    return (
      <div
        className={cn(
          'rounded-2xl border border-dashed border-gray-200 bg-white/30 px-6 py-14 text-center text-sm text-gray-500',
          className
        )}
      >
        {emptyMessage}
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        className
      )}
    >
      {patients.map((p) => (
        <PatientCard key={p.id} patient={p} />
      ))}
    </div>
  )
}
