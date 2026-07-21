'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronDown,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { BrandLogo } from '@/components/molecules/header/BrandLogo'
import { HeaderNav } from '@/components/molecules/header/HeaderNav'
import { UserMenu } from '@/components/molecules/header/UserMenu'
import { useDashboardCustomization } from '@/components/providers/DashboardCustomizationProvider'
import { cn } from '@/lib/utils'
import { useEffect, useMemo, useState } from 'react'
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react'
import { AnimatePresence, motion } from 'framer-motion'
import { UserMenuItem } from '@/components/molecules/header/UserMenuItem'
import { POPOVER_SURFACE_CLASSNAME } from '@/components/ui/popover-surface'
import { LogoutButton } from '@/components/molecules/header/LogoutButton'

interface AppHeaderProps {
  user: {
    firstName: string | null
    lastName: string | null
    email: string
    rppsNumber?: string | null
  }
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Tableau de bord', available: true },
  {
    href: '/patients',
    label: 'Patients',
    available: true,
    matchPrefix: true as const,
  },
  { href: '/sessions/new', label: 'Nouvelle session', available: false },
]

function DashboardActions() {
  const { openLibrary } = useDashboardCustomization()

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={openLibrary}
        className="flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 hover:shadow-sm active:scale-95"
        aria-label="Ajouter un widget"
      >
        <Sparkles className="h-4 w-4 text-blue-600" />
      </button>
    </div>
  )
}

function MobileNav({
  isDashboard,
  user,
}: {
  isDashboard: boolean
  user: AppHeaderProps['user']
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const { openLibrary } = useDashboardCustomization()

  // Reset nested accordion when the menu closes.
  useEffect(() => {
    if (!open) setAccountOpen(false)
  }, [open])

  // Very narrow viewports: bottom-end + shift() can feel glued to the left; nudge the panel right.
  const [narrowViewport, setNarrowViewport] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 340px)')
    const sync = () => setNarrowViewport(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const initials =
    `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() ||
    user.email?.[0]?.toUpperCase() ||
    '?'

  const items = useMemo(
    () => [
      {
        href: '/dashboard',
        label: 'Tableau de bord',
        available: true,
        matchPrefix: false as const,
        icon: <LayoutDashboard className="h-4 w-4 opacity-70" />,
      },
      {
        href: '/patients',
        label: 'Patients',
        available: true,
        matchPrefix: true as const,
        icon: <Users className="h-4 w-4 opacity-70" />,
      },
      {
        href: '/sessions/new',
        label: 'Nouvelle session',
        available: false,
        matchPrefix: false as const,
        icon: <Plus className="h-4 w-4 opacity-40" />,
      },
    ],
    [],
  )

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    middleware: [
      offset(() => ({
        mainAxis: 8,
        crossAxis: narrowViewport ? 14 : 0,
      })),
      flip(),
      shift({ padding: narrowViewport ? 12 : 8 }),
    ],
    placement: 'bottom-end',
    whileElementsMounted: autoUpdate,
  })

  const click = useClick(context)
  const dismiss = useDismiss(context)
  const role = useRole(context)
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, role])

  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        {...getReferenceProps()}
        className={cn(
          'md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition-all hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900 active:scale-95',
          open && 'border-gray-300 bg-gray-50 shadow-inner',
        )}
        aria-label="Ouvrir le menu"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Menu className="h-5 w-5" />
      </button>

      <FloatingPortal>
        <AnimatePresence>
          {open && (
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="z-50 md:hidden"
              {...getFloatingProps()}
            >
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className={cn('w-72', POPOVER_SURFACE_CLASSNAME)}
              >
                <div className="px-2 py-2">
                  {items.map((item) => {
                    const active = item.matchPrefix
                      ? pathname.startsWith(item.href)
                      : pathname === item.href
                    if (!item.available) {
                      return (
                        <div
                          key={item.href}
                          className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-gray-400"
                          title="Disponible prochainement"
                        >
                          <div className="flex items-center gap-2.5">
                            {item.icon}
                            {item.label}
                          </div>
                          <span className="text-[11px] font-semibold">Bientôt</span>
                        </div>
                      )
                    }

                    return (
                      <UserMenuItem
                        key={item.href}
                        href={item.href}
                        onSelect={() => setOpen(false)}
                        icon={item.icon}
                        className={cn(
                          active && 'bg-blue-50/60 text-blue-700 hover:bg-blue-50/60 hover:text-blue-700',
                        )}
                      >
                        {item.label}
                      </UserMenuItem>
                    )
                  })}
                </div>

                <div className="mx-2 my-1.5 h-px bg-gray-200/50" />

                {isDashboard && (
                  <div className="px-2 pb-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false)
                        openLibrary()
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-all hover:bg-black/5 hover:text-gray-900 active:scale-98"
                    >
                      <div className="flex items-center gap-2.5">
                        <Sparkles className="h-4 w-4 text-blue-600" />
                        Ajouter un widget
                      </div>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                        <Sparkles className="h-4 w-4 text-blue-600" />
                      </span>
                    </button>
                  </div>
                )}

                <div className="mx-2 my-1.5 h-px bg-gray-200/50" />

                {/* Collapsed by default: account actions (settings, logout, etc.) */}
                <div className="px-2 pb-2">
                  <button
                    type="button"
                    onClick={() => setAccountOpen((v) => !v)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-all hover:bg-black/5 hover:text-gray-900 active:scale-98',
                      accountOpen && 'bg-black/5',
                    )}
                    aria-expanded={accountOpen}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-50 text-[11px] font-bold text-blue-600">
                        {initials}
                      </div>
                      Compte
                    </div>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-gray-400 transition-transform duration-200',
                        accountOpen && 'rotate-180',
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {accountOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="mt-1 space-y-0.5">
                          <UserMenuItem
                            href="/settings?tab=preferences"
                            onSelect={() => setOpen(false)}
                            icon={<Settings className="h-4 w-4 opacity-70" />}
                          >
                            Paramètres
                          </UserMenuItem>
                        </div>

                        <div className="mx-2 my-1.5 h-px bg-gray-200/50" />

                        <LogoutButton
                          variant="full"
                          className="w-full !justify-start !px-3 !py-2.5 !rounded-xl !text-sm !font-medium hover:!bg-red-100/50 !text-red-600 border-none bg-transparent"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </FloatingPortal>
    </>
  )
}

export function AppHeader({ user }: AppHeaderProps) {
  const pathname = usePathname()
  const isDashboard = pathname === '/dashboard'

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-100 backdrop-blur-md">
      <div className="mx-auto relative flex h-[64px] items-center justify-between px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="transition-opacity hover:opacity-90">
            <BrandLogo />
          </Link>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2">
          <HeaderNav items={NAV_ITEMS} />
        </div>

        <div className="flex items-center gap-3">
          <MobileNav isDashboard={isDashboard} user={user} />
          {isDashboard && (
            <div className="hidden md:block">
              <DashboardActions />
            </div>
          )}
          <div className="hidden md:block">
            <UserMenu user={user} />
          </div>
        </div>
      </div>
    </header>
  )
}
