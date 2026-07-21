import { DASHBOARD_CARD_CLASSNAME } from '@/components/ui/dashboard-card'

export function DashboardStatsCard({
  monthLabel,
  bars,
}: {
  monthLabel: string
  bars: number[]
}) {
  const max = Math.max(...bars, 1)

  return (
    <section className={`${DASHBOARD_CARD_CLASSNAME} h-full p-8 flex flex-col`}>
      <div className="mb-8 flex items-center justify-between">
        <h3 className="text-xl font-bold text-gray-900">Statistiques</h3>
        <div className="select-none text-xs text-gray-300">{monthLabel}</div>
      </div>

      <div className="flex gap-0 divide-x divide-gray-100">
        <div className="flex-1 pr-6">
          <p className="mb-1 text-xs text-gray-400">Patients actifs</p>
          <p className="text-4xl font-bold text-gray-200">—</p>
        </div>
        <div className="flex-1 px-6">
          <p className="mb-1 text-xs text-gray-400">Sessions ce mois</p>
          <p className="text-4xl font-bold text-[#007AFF]/30">—</p>
        </div>
        <div className="flex-1 pl-6">
          <p className="mb-1 text-xs text-gray-400">1RM moyen (kg)</p>
          <p className="text-4xl font-bold text-gray-200">—</p>
        </div>
      </div>

      <div className="mt-8 flex flex-1 items-end gap-1 min-h-0">
        {bars.map((h, i) => {
          const pct = (h / max) * 100
          const isBlue = i >= 7
          return (
            <div
              key={i}
              className={['flex-1 rounded-full', isBlue ? 'bg-[#007AFF]/20' : 'bg-gray-100'].join(' ')}
              style={{ height: `${pct}%` }}
            />
          )
        })}
      </div>
      <p className="mt-3 text-center text-[11px] text-gray-300">
        Données disponibles après Épics 3 &amp; 4
      </p>
    </section>
  )
}

