'use client'

import type { PatientListItem } from '@/lib/patients-types'
import { PatientRow } from '@/components/molecules/PatientRow'
import { cn } from '@/lib/utils'

export function PatientTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200/60 bg-white/40">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200/80 bg-gray-50/80">
            {['Patient', 'Âge', 'Pathologie', 'Dernière session', 'Sessions', ''].map(
              (h) => (
                <th key={h} className="px-4 py-3 font-semibold text-gray-600">
                  <div className="h-4 w-20 animate-pulse rounded bg-gray-200/80" />
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} className="border-b border-gray-100/80">
              <td className="px-4 py-3">
                <div className="h-4 w-40 animate-pulse rounded bg-gray-100" />
              </td>
              <td className="px-4 py-3">
                <div className="h-4 w-8 animate-pulse rounded bg-gray-100" />
              </td>
              <td className="px-4 py-3">
                <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
              </td>
              <td className="px-4 py-3">
                <div className="h-4 w-36 animate-pulse rounded bg-gray-100" />
              </td>
              <td className="px-4 py-3">
                <div className="h-4 w-6 animate-pulse rounded bg-gray-100" />
              </td>
              <td className="px-4 py-3">
                <div className="ml-auto h-4 w-12 animate-pulse rounded bg-gray-100" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
        'overflow-x-auto rounded-2xl border border-gray-200/60 bg-white/40 shadow-[0_1px_6px_rgba(0,0,0,0.04)] backdrop-blur-sm',
        className
      )}
    >
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200/80 bg-gray-50/80 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <th className="px-4 py-3">Patient</th>
            <th className="px-4 py-3">Âge</th>
            <th className="px-4 py-3">Pathologie</th>
            <th className="px-4 py-3">Dernière session</th>
            <th className="px-4 py-3 text-center">Sessions</th>
            <th className="px-4 py-3 text-right" />
          </tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <PatientRow key={p.id} patient={p} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
