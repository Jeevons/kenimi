import type { ReactNode } from 'react'

interface SectionCardProps {
  icon: ReactNode
  iconColorClass: string
  title: string
  children: ReactNode
}

export function SectionCard({ icon, iconColorClass, title, children }: SectionCardProps) {
  return (
    <section className="bg-white border border-gray-200 rounded-[24px] p-8 shadow-sm transition-all hover:border-gray-300">
      <div className="flex items-center gap-3 mb-8">
        <div className={`p-2 rounded-lg ${iconColorClass}`}>
          {icon}
        </div>
        <h3 className="text-xl font-bold text-gray-900">{title}</h3>
      </div>
      {children}
    </section>
  )
}
