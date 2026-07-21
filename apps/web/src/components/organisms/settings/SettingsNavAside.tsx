'use client'

import { LogoutButton } from '@/components/molecules/header/LogoutButton'
import { SettingsNav } from '@/components/organisms/settings/SettingsNav'
import { useSettingsLayout } from '@/components/organisms/settings/SettingsLayoutProvider'

export function SettingsNavAside() {
  const { compact } = useSettingsLayout()
  if (compact) return null

  return (
    <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
      <SettingsNav />
      <div className="mt-2 border-t border-gray-100 pt-2">
        <LogoutButton
          variant="full"
          className="w-full justify-start rounded-xl bg-red-500 px-3 py-2.5 text-sm font-medium text-white hover:scale-105 hover:bg-red-500  [&_svg]:text-white"
        />
      </div>
    </div>
  )
}
