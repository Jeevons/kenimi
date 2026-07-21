'use client'

import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

/** Same breakpoint as Tailwind `md` / `HeaderNav` (`md:flex` → 768px). */
const MD_MIN_PX = 768

type SettingsLayoutContextValue = { compact: boolean }

const SettingsLayoutContext = createContext<SettingsLayoutContextValue | null>(null)

export function SettingsLayoutProvider({ children }: { children: ReactNode }) {
  const [compact, setCompact] = useState(false)

  useLayoutEffect(() => {
    const readCompact = () => !window.matchMedia(`(min-width: ${MD_MIN_PX}px)`).matches
    const sync = () => setCompact(readCompact())
    sync()

    const mq = window.matchMedia(`(min-width: ${MD_MIN_PX}px)`)
    mq.addEventListener('change', sync)
    window.addEventListener('resize', sync)
    return () => {
      mq.removeEventListener('change', sync)
      window.removeEventListener('resize', sync)
    }
  }, [])

  const value = useMemo(() => ({ compact }), [compact])

  return (
    <SettingsLayoutContext.Provider value={value}>{children}</SettingsLayoutContext.Provider>
  )
}

export function useSettingsLayout() {
  const ctx = useContext(SettingsLayoutContext)
  if (!ctx) {
    throw new Error('useSettingsLayout must be used within SettingsLayoutProvider')
  }
  return ctx
}
