import { User } from 'lucide-react'
import { DASHBOARD_CARD_CLASSNAME } from '@/components/ui/dashboard-card'

export function DashboardRecentPatientsCard({
  patients,
}: {
  patients: {
    initials: string
    name: string
    exercise: string
    since: string
    color: string
    text: string
  }[]
}) {
  return (
    <section className={`${DASHBOARD_CARD_CLASSNAME} h-full p-6 flex flex-col`}>
      <div className="mb-6 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Patients récents</h3>
        <span className="cursor-not-allowed select-none text-xs text-gray-300">
          Voir tous
        </span>
      </div>
      <div className="space-y-4 flex-1 overflow-y-auto">
        {patients.map(({ initials, name, exercise, since, color, text }) => (
          <div key={name} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${color} ${text} text-sm font-bold`}
              >
                {initials}
              </div>
              <div>
                <p className="text-sm font-bold leading-tight text-gray-900">
                  {name}
                </p>
                <p className="text-xs text-gray-400">
                  {exercise} · <span className="text-gray-300">{since}</span>
                </p>
              </div>
            </div>
            <button
              disabled
              title="Disponible après Épic 3"
              className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-xl border border-gray-100 bg-gray-50 text-gray-300"
            >
              <User className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

