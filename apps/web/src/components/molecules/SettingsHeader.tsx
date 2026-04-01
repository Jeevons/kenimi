'use client'

import { UserAvatar } from '@/components/atoms/UserAvatar'

export interface SettingsHeaderUser {
  firstName: string | null
  lastName: string | null
  email: string
  rppsNumber?: string | null
}

export function SettingsHeader({ user }: { user: SettingsHeaderUser }) {
  return (
    <header className="flex min-w-0 max-w-full flex-col md:gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl md:text-3xl">
        Paramètres
      </h1>

      <div className="hidden w-full min-w-0 items-center justify-start gap-3 md:flex">
        <UserAvatar firstName={user.firstName} lastName={user.lastName} size="lg" />
        <div className="min-w-0 text-left">
          <p className="truncate text-sm font-semibold text-gray-900">
            {user.email}
          </p>
          <p className="truncate text-xs font-medium text-[#64748B]">
            RPPS: {user.rppsNumber || 'Non renseigné'}
          </p>
        </div>
      </div>
    </header>
  )
}

