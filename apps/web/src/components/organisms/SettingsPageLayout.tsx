'use client'

import type { ReactNode } from 'react'

export function SettingsPageLayout({
  nav,
  children,
}: {
  nav: ReactNode
  children: ReactNode
}) {
  // Mobile: flex column only below md (`max-md:flex`) so above md the container is pure grid —
  // mixing `flex` + `md:grid` on one node can confuse stretch/sticky for the aside. Desktop: outer
  // col spans full row height; inner `sticky` keeps the nav pinned in `main`’s scrollport.
  return (
    <div className="min-w-0 gap-5 sm:gap-6 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col md:grid md:grid-cols-12 md:gap-8">
      <div className="min-w-0 max-md:shrink-0 md:col-span-4 md:min-h-0">
        <div className="sticky top-0 z-20 -mx-3 min-w-0 px-3 pb-3 sm:-mx-6 sm:px-6 md:top-6 md:mx-0 md:border-b-0 md:bg-transparent md:px-0 md:pb-0">
          {nav}
        </div>
      </div>

      <div className="min-w-0 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col md:col-span-8">
        {children}
      </div>
    </div>
  )
}

