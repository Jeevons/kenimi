import { cn } from '@/lib/utils'

export function DashboardHeader({
  greeting,
  firstName,
  today,
  className,
}: {
  greeting: string
  firstName: string
  today: string
  className?: string
}) {
  return (
    <header className={cn('mb-6 flex items-end justify-between gap-6', className)}>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-500">
          {greeting}{firstName ? `, ${firstName}` : ''}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">
          Tableau de bord
        </h1>
      </div>
      <p className="hidden text-sm font-medium text-gray-400 md:block">
        {today}
      </p>
    </header>
  )
}

