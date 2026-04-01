import type { ReactNode } from 'react'

export function DashboardLayout({
  left,
  right,
}: {
  left: ReactNode
  right: ReactNode
}) {
  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 space-y-6 lg:col-span-7">{left}</div>
      <div className="col-span-12 space-y-6 lg:col-span-5">{right}</div>
    </div>
  )
}

