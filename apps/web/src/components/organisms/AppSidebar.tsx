'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Zap, Settings } from 'lucide-react'
import { BrandLogo } from '@/components/molecules/BrandLogo'
import { LogoutButton } from '@/components/molecules/LogoutButton'

interface AppSidebarProps {
  user: {
    firstName: string | null
    lastName: string | null
    email: string
  }
}

const NAV_ITEMS: {
  href: string
  label: string
  icon: React.ElementType
  available: boolean
  matchPrefix?: boolean
}[] = [
  { href: '/dashboard',       label: 'Dashboard',         icon: LayoutDashboard, available: true },
  { href: '/patients',        label: 'Patients',           icon: Users,           available: false },
  { href: '/sessions/new',    label: 'Nouvelle session',   icon: Zap,             available: false },
  { href: '/settings',        label: 'Paramètres',         icon: Settings,        available: true, matchPrefix: true },
]

export function AppSidebar({ user }: AppSidebarProps) {
  const pathname = usePathname()

  const isActive = (href: string, matchPrefix?: boolean) => {
    if (matchPrefix) return pathname.startsWith(href)
    return pathname === href
  }

  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?'
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email

  return (
    <aside className="w-[220px] flex-shrink-0 bg-white border-r border-gray-200 flex flex-col h-full">

      {/* Logo */}
      <div className="px-5 py-6">
        <BrandLogo />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon, available, matchPrefix }) => {
          const active = available && isActive(href, matchPrefix)

          if (!available) {
            return (
              <div
                key={href}
                title="Disponible prochainement"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-300 cursor-not-allowed select-none"
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{label}</span>
                <span className="ml-auto text-[9px] font-bold bg-gray-100 text-gray-300 px-1.5 py-0.5 rounded-md tracking-wide flex-shrink-0">
                  BIENTÔT
                </span>
              </div>
            )
          }

          return (
            <Link
              key={href}
              href={href}
              className={[
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active
                  ? 'bg-violet-50 text-violet-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              ].join(' ')}
            >
              <Icon className={['w-4 h-4 flex-shrink-0', active ? 'text-violet-600' : 'text-gray-400'].join(' ')} />
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* User footer */}
      <div className="p-4 border-t border-gray-100 space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-900 truncate">{displayName}</p>
            <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
          </div>
        </div>
        <LogoutButton variant="full" className="w-full text-xs justify-start" />
      </div>

    </aside>
  )
}
