'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BrandLogo } from '@/components/molecules/BrandLogo'
import { LogoutButton } from '@/components/molecules/LogoutButton'

interface AppHeaderProps {
  user: {
    firstName: string | null
    lastName: string | null
    email: string
  }
}

const NAV_ITEMS: { href: string; label: string; available: boolean; matchPrefix?: boolean }[] = [
  { href: '/dashboard',    label: 'Dashboard',        available: true },
  { href: '/patients',     label: 'Patients',          available: false },
  { href: '/sessions/new', label: 'Nouvelle session',  available: false },
  { href: '/settings',     label: 'Paramètres',        available: true, matchPrefix: true },
]

export function AppHeader({ user }: AppHeaderProps) {
  const pathname = usePathname()

  const isActive = (href: string, matchPrefix?: boolean) =>
    matchPrefix ? pathname.startsWith(href) : pathname === href

  const initials =
    `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?'
  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email

  return (
    <header className="bg-white border-b border-gray-100 px-8 flex items-center justify-between h-[68px] flex-shrink-0">

      {/* Left: logo + nav */}
      <div className="flex items-center gap-10">
        <BrandLogo />

        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, available, matchPrefix }) => {
            if (!available) {
              return (
                <span
                  key={href}
                  title="Disponible prochainement"
                  className="px-4 py-2 text-sm font-medium text-gray-300 cursor-not-allowed select-none"
                >
                  {label}
                </span>
              )
            }

            const active = isActive(href, matchPrefix)
            return (
              <Link
                key={href}
                href={href}
                className={[
                  'px-4 pb-[2px] text-sm font-medium border-b-2 transition-colors',
                  active
                    ? 'text-gray-900 border-[#007AFF]'
                    : 'text-gray-400 border-transparent hover:text-gray-700',
                ].join(' ')}
              >
                {label}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Right: user info + logout */}
      <div className="flex items-center gap-3">
        <p className="text-sm font-medium text-gray-700 hidden md:block">{displayName}</p>
        <div className="w-9 h-9 rounded-full bg-[#007AFF]/10 flex items-center justify-center text-[#007AFF] text-sm font-bold select-none">
          {initials}
        </div>
        <LogoutButton variant="icon" />
      </div>

    </header>
  )
}
