'use client'

import React, { useEffect, useState } from 'react'
import { User, Mail, KeyRound, SlidersHorizontal, AlertTriangle } from 'lucide-react'

const NAV_ITEMS: { id: string; label: string; icon: React.ElementType; color: string; danger?: boolean }[] = [
  { id: 'section-profil',       label: 'Informations personnelles',     icon: User,              color: 'group-hover:text-violet-500' },
  { id: 'section-email',        label: 'Adresse e-mail', icon: Mail,              color: 'group-hover:text-blue-500'   },
  { id: 'section-password',     label: 'Mot de passe',   icon: KeyRound,          color: 'group-hover:text-green-500'  },
  { id: 'section-preferences',  label: 'Préférences',    icon: SlidersHorizontal, color: 'group-hover:text-amber-500'  },
  { id: 'section-danger',       label: 'Zone de danger', icon: AlertTriangle,     color: 'group-hover:text-red-500', danger: true },
]

export function SettingsNav() {
  const [activeId, setActiveId] = useState<string>('section-profil')

  useEffect(() => {
    const scrollContainer = document.querySelector('main')
    if (!scrollContainer) return

    const onScroll = () => {
      const { scrollTop, clientHeight, scrollHeight } = scrollContainer

      // Si on est en bas, activer la dernière section
      if (scrollTop + clientHeight >= scrollHeight - 16) {
        setActiveId(NAV_ITEMS[NAV_ITEMS.length - 1]?.id ?? 'section-profil')
        return
      }

      const trigger = scrollTop + clientHeight * 0.35
      let current = NAV_ITEMS[0]?.id ?? 'section-profil'
      for (const { id } of NAV_ITEMS) {
        const el = document.getElementById(id)
        if (el && el.offsetTop <= trigger) current = id
      }
      setActiveId(current)
    }

    scrollContainer.addEventListener('scroll', onScroll, { passive: true })
    onScroll() // état initial au montage
    return () => scrollContainer.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ id, label, icon: Icon, color, danger }) => {
        const isActive = activeId === id
        return (
          <a
            key={id}
            href={`#${id}`}
            className={[
              'group flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold transition-all',
              danger
                ? isActive
                  ? 'bg-red-50 text-red-500'
                  : 'text-red-400 hover:bg-red-50 hover:text-red-500'
                : isActive
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900',
            ].join(' ')}
          >
            <Icon className={[
              'w-5 h-5 flex-shrink-0 transition-colors',
              danger
                ? isActive ? 'text-red-500' : 'text-red-300 group-hover:text-red-500'
                : isActive ? 'text-gray-700' : `text-gray-400 ${color}`,
            ].join(' ')} />
            {label}
          </a>
        )
      })}
    </nav>
  )
}

