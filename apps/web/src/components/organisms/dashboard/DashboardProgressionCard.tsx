import { DASHBOARD_CARD_CLASSNAME } from '@/components/ui/dashboard-card'

export function DashboardProgressionCard({
  bars,
}: {
  bars: { label: string; height: number; active: boolean }[]
}) {
  return (
    <section className={`${DASHBOARD_CARD_CLASSNAME} h-full p-8 flex flex-col`}>
      <div className="mb-2 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="select-none rounded-xl bg-gray-100 p-2 text-lg">📈</div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            Progression 1RM
          </h2>
        </div>
        <div className="cursor-default select-none rounded-full border border-gray-200 bg-gray-50 px-4 py-1 text-xs font-medium text-gray-500">
          Cette semaine
        </div>
      </div>

      <p className="mb-10 max-w-xs text-sm text-gray-400">
        Évolution du meilleur 1RM estimé sur vos sessions de la semaine.
      </p>

      <div className="relative flex flex-1 items-end min-h-0">
        <div className="pointer-events-none absolute bottom-10 left-0 z-10">
          <span className="text-5xl font-bold leading-none text-gray-900">
            +12 kg
          </span>
          <p className="mt-2 max-w-[110px] text-xs leading-relaxed text-gray-400">
            Progression moy.<br />
            vs session précédente
          </p>
        </div>

        <div className="ml-[168px] flex flex-1 items-end justify-around">
          {bars.map(({ label, height, active }) => (
            <div key={label} className="flex flex-col items-center gap-3">
              {active ? (
                <div className="relative flex flex-col items-center">
                  <div className="absolute -top-8 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                    145 kg
                  </div>
                  <div
                    className="relative flex w-10 justify-center rounded-3xl bg-gray-50"
                    style={{ height }}
                  >
                    <div className="absolute h-full w-0.5 rounded-full bg-gray-200" />
                    <div
                      className="absolute h-3.5 w-3.5 rounded-full border-2 border-white bg-[#1A1C2E] shadow"
                      style={{ top: height * 0.25 }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  className="relative flex w-0.5 justify-center rounded-full bg-gray-100"
                  style={{ height }}
                >
                  <div className="absolute -top-1.5 h-3 w-3 rounded-full bg-blue-200" />
                </div>
              )}

              <span
                className={[
                  'flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                  active ? 'bg-[#1A1C2E] text-white' : 'bg-gray-100 text-gray-500',
                ].join(' ')}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

