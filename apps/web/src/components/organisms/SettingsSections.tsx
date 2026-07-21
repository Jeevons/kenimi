'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { LogoutButton } from '@/components/molecules/header/LogoutButton'
import { useSettingsLayout } from '@/components/organisms/settings/SettingsLayoutProvider'
import { SectionCard } from '@/components/ui/SectionCard'
import { Surface } from '@/components/ui/Surface'
import { cn } from '@/lib/utils'

export interface SettingsSection {
  id: string
  title: string
  iconColorClass: string
  icon: ReactNode
  content: ReactNode
}

export function SettingsSections({ sections }: { sections: SettingsSection[] }) {
  const { compact: isCompact } = useSettingsLayout()
  const [openId, setOpenId] = useState<string | null>(sections[0]?.id ?? null)

  // If landing on a hash (or changing hash), open that section on compact screens.
  useEffect(() => {
    if (!isCompact) return

    const applyHash = () => {
      const id = window.location.hash?.slice(1)
      if (!id) return
      if (sections.some((s) => s.id === id)) setOpenId(id)
    }

    applyHash()
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [isCompact, sections])

  const byId = useMemo(() => new Set(sections.map((s) => s.id)), [sections])

  const toggle = (id: string) => {
    if (!byId.has(id)) return
    setOpenId((prev) => {
      const next = prev === id ? null : id
      if (typeof window !== 'undefined') {
        const path = window.location.pathname + window.location.search
        const slug = next
        queueMicrotask(() => {
          window.history.replaceState(null, '', slug ? `${path}#${slug}` : path)
        })
      }
      return next
    })
  }

  if (!isCompact) {
    // Desktop/tablet: keep the classic "all open" layout.
    return (
      <div className="min-w-0 max-w-full space-y-8">
        {sections.map((s) => (
          <div key={s.id} id={s.id} className="min-w-0 max-w-full">
            <SectionCard iconColorClass={s.iconColorClass} title={s.title} icon={s.icon}>
              {s.content}
            </SectionCard>
          </div>
        ))}
        <div className="h-10" />
      </div>
    )
  }

  return (
    <div className="flex min-h-0 w-full max-w-full flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3">
        {sections.map((s) => {
          const isOpen = openId === s.id
          return (
            <Surface key={s.id} asElement="section" className="min-w-0 max-w-full overflow-hidden">
              <button
                type="button"
                onClick={() => toggle(s.id)}
                className="flex w-full min-w-0 max-w-full items-center justify-between gap-2 px-3 py-3.5 text-left sm:gap-4 sm:px-6 sm:py-5"
                aria-expanded={isOpen}
                aria-controls={`${s.id}-content`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className={cn('shrink-0 rounded-lg p-2', s.iconColorClass)}>{s.icon}</div>
                  <h3 className="min-w-0 flex-1 break-words text-left text-sm font-bold leading-snug text-gray-900 sm:text-base">
                    {s.title}
                  </h3>
                </div>
                <ChevronDown
                  className={cn(
                    'h-5 w-5 shrink-0 text-gray-400 transition-transform duration-200',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`${s.id}-content`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div id={s.id} className="min-w-0 max-w-full px-3 pb-4 sm:px-6 sm:pb-6">
                      <div className="min-w-0 max-w-full">{s.content}</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Surface>
          )
        })}
      </div>

      <div
        className={cn(
          'shrink-0 -mx-3 px-3 py-3 pt-4 sm:-mx-6 sm:px-6 sm:py-4 sm:pt-5',
          'pb-[max(0.75rem,env(safe-area-inset-bottom))]',
        )}
      >
        <LogoutButton
          variant="full"
          className="w-full justify-start rounded-xl bg-red-500 px-3 py-2.5 text-sm font-medium text-white hover:scale-105 hover:bg-red-500  [&_svg]:text-white"
        />
      </div>
    </div>
  )
}

