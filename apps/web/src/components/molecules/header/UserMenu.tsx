'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, Settings, User } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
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
import { cn } from '@/lib/utils'
import { LogoutButton } from '@/components/molecules/header/LogoutButton'
import { UserMenuItem } from '@/components/molecules/header/UserMenuItem'
import { POPOVER_SURFACE_CLASSNAME } from '@/components/ui/popover-surface'

export interface UserMenuUser {
  firstName: string | null
  lastName: string | null
  email: string
  rppsNumber?: string | null
}

function getInitials(user: UserMenuUser) {
  return `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?'
}

function getDisplayName(user: UserMenuUser) {
  return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email
}

export function UserMenu({ user }: { user: UserMenuUser }) {
  const [isOpen, setIsOpen] = useState(false)

  const initials = useMemo(() => getInitials(user), [user])
  const displayName = useMemo(() => getDisplayName(user), [user])

  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    middleware: [offset(8), flip(), shift()],
    placement: 'bottom-end',
    whileElementsMounted: autoUpdate,
  })

  const click = useClick(context)
  const dismiss = useDismiss(context)
  const role = useRole(context)

  const { getReferenceProps, getFloatingProps } = useInteractions([
    click,
    dismiss,
    role,
  ])

  return (
    <div className="flex items-center gap-4">
      <button
        ref={refs.setReference}
        {...getReferenceProps()}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Menu utilisateur pour ${displayName}`}
        className={cn(
          'group flex items-center gap-2 rounded-full border border-gray-200 p-1 pr-3 transition-all active:scale-95',
          isOpen
            ? 'border-gray-300 bg-gray-50 shadow-inner'
            : 'bg-white hover:border-gray-300 hover:shadow-sm'
        )}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600 ring-2 ring-transparent transition-all group-hover:ring-blue-100">
          {initials}
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-gray-400 transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      <FloatingPortal>
        <AnimatePresence>
          {isOpen && (
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="z-50"
              {...getFloatingProps()}
            >
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className={cn('w-64', POPOVER_SURFACE_CLASSNAME)}
              >
                <div className="mb-1 px-3 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                      {initials}
                    </div>
                    <div className="flex flex-col overflow-hidden">
                      <p className="truncate text-sm font-bold leading-tight text-gray-900">
                        {displayName}
                      </p>
                      <p className="truncate text-[11px] font-medium text-gray-500">
                        {user.email}
                      </p>
                      <p className="truncate text-xs font-medium text-[#64748B]">
                        RPPS: {user.rppsNumber || 'Non renseigné'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mx-2 mb-1.5 h-px bg-gray-200/50" />

                <div className="space-y-0.5">
                  <UserMenuItem
                    href="/settings?tab=preferences"
                    onSelect={() => setIsOpen(false)}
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
            </div>
          )}
        </AnimatePresence>
      </FloatingPortal>
    </div>
  )
}

