'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function UserMenuItem({
  href,
  icon,
  children,
  onSelect,
  className,
}: {
  href: string
  icon: ReactNode
  children: ReactNode
  onSelect?: () => void
  className?: string
}) {
  return (
    <Link
      href={href}
      onClick={onSelect}
      className={cn(
        'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition-all hover:bg-black/5 hover:text-gray-900 active:scale-98',
        className
      )}
    >
      {icon}
      {children}
    </Link>
  )
}

