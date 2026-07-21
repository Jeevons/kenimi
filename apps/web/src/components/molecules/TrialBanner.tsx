import { Clock, AlertCircle } from 'lucide-react'

interface TrialBannerProps {
  trialEndsAt: Date | string | null
}

function getDaysLeft(trialEndsAt: Date | string | null): number {
  if (!trialEndsAt) return 0
  const end = new Date(trialEndsAt)
  const now = new Date()
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
}

export function TrialBanner({ trialEndsAt }: TrialBannerProps) {
  const daysLeft = getDaysLeft(trialEndsAt)

  const isUrgent = daysLeft <= 3
  const bgClass = isUrgent ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'
  const textClass = isUrgent ? 'text-red-800' : 'text-amber-800'
  const iconClass = isUrgent ? 'text-red-500' : 'text-amber-500'
  const Icon = isUrgent ? AlertCircle : Clock

  return (
    <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl border ${bgClass}`}>
      <Icon className={`w-4 h-4 flex-shrink-0 ${iconClass}`} />
      <p className={`text-sm font-medium ${textClass}`}>
        Période d&apos;essai gratuit —{' '}
        <span className="font-bold">
          {daysLeft === 0
            ? 'expire aujourd\'hui'
            : `${daysLeft} jour${daysLeft > 1 ? 's' : ''} restant${daysLeft > 1 ? 's' : ''}`}
        </span>
      </p>
      <div className="ml-auto">
        <button
          disabled
          title="Disponible prochainement"
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-700 cursor-not-allowed opacity-60"
        >
          S&apos;abonner
        </button>
      </div>
    </div>
  )
}
