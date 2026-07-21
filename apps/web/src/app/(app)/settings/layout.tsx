import type { ReactNode } from 'react'
import { SettingsLayoutProvider } from '@/components/organisms/settings/SettingsLayoutProvider'

export default function SettingsRouteLayout({ children }: { children: ReactNode }) {
  return <SettingsLayoutProvider>{children}</SettingsLayoutProvider>
}
