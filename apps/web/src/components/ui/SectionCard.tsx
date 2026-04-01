import type { ReactNode } from 'react'
import { Surface } from '@/components/ui/Surface'

interface SectionCardProps {
  icon: ReactNode
  iconColorClass: string
  title: string
  children: ReactNode
}

export function SectionCard({ icon, iconColorClass, title, children }: SectionCardProps) {
  return (
    <Surface
      asElement="section"
      className="min-w-0 max-w-full p-4 transition-all hover:border-gray-300 sm:p-7 md:p-8"
    >
      <div className="mb-8 flex min-w-0 items-start gap-3 sm:items-center">
        <div className={`shrink-0 rounded-lg p-2 ${iconColorClass}`}>
          {icon}
        </div>
        <h3 className="min-w-0 flex-1 break-words text-base font-bold text-gray-900 sm:text-lg md:text-xl">
          {title}
        </h3>
      </div>
      {children}
    </Surface>
  )
}
