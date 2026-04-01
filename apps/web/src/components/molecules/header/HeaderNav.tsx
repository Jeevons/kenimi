'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface HeaderNavItem {
  href: string
  label: string
  available: boolean
  matchPrefix?: boolean
}

export function HeaderNav({ items }: { items: HeaderNavItem[] }) {
  const pathname = usePathname()
  const isActive = (href: string, matchPrefix?: boolean) =>
    matchPrefix ? pathname.startsWith(href) : pathname === href

  return (
    <nav className="hidden items-center rounded-2xl border border-gray-200/50 bg-white/50 p-1 md:flex">
      {items.map(({ href, label, available, matchPrefix }) => {
        const active = isActive(href, matchPrefix)

        if (!available) {
          return (
            <span
              key={href}
              className="cursor-not-allowed select-none px-4 py-2 text-sm font-medium text-gray-300"
              title="Disponible prochainement"
            >
              {label}
            </span>
          )
        }

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'relative px-4 py-2 text-sm font-medium transition-colors duration-200',
              active ? 'text-blue-600' : 'text-gray-500 hover:text-gray-900'
            )}
          >
            {active && (
              <motion.div
                layoutId="header-active-pill"
                className="absolute inset-0 rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.06)]"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="relative z-10">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

