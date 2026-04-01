export function DashboardTrialCard({
  isTrial,
  isUrgent,
  daysLeft,
}: {
  isTrial: boolean
  isUrgent: boolean
  daysLeft: number
}) {
  if (isTrial) {
    return (
      <section
        className={[
          'relative h-full flex flex-col justify-between overflow-hidden rounded-[2rem] border border-gray-100 p-6',
          isUrgent
            ? 'bg-gradient-to-br from-red-500 to-orange-400'
            : 'bg-gradient-to-br from-amber-400 to-orange-500',
        ].join(' ')}
      >
        <div className="relative z-10">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/80">
            Période d&apos;essai
          </p>
          <h3 className="text-lg font-bold leading-tight text-white">
            {daysLeft === 0
              ? "Expire aujourd'hui"
              : `${daysLeft} jour${daysLeft > 1 ? 's' : ''} restant${daysLeft > 1 ? 's' : ''}`}
          </h3>
          <p className="mt-2 text-xs text-white/70">
            Passez à l&apos;abonnement complet pour conserver l&apos;accès.
          </p>
        </div>
        <button
          disabled
          className="relative z-10 mt-4 flex w-full cursor-not-allowed items-center justify-between rounded-2xl bg-white px-5 py-3 text-sm font-bold text-gray-900 opacity-80"
        >
          S&apos;abonner <span>→</span>
        </button>
        <div className="absolute -bottom-8 -right-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
      </section>
    )
  }

  return (
    <section className="relative h-full flex flex-col justify-between overflow-hidden rounded-[2rem] border border-gray-100 bg-gradient-to-br from-[#007AFF] to-[#5856D6] p-6">
      <div className="relative z-10">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/80">
          À venir
        </p>
        <h3 className="text-lg font-bold leading-tight text-white">
          Fonctionnalités prochaines
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-white/70">
          Gestion patients, sessions 1RM, graphiques de progression — disponibles dans les prochains épics.
        </p>
      </div>
      <button
        disabled
        className="relative z-10 mt-4 flex w-full cursor-not-allowed items-center justify-between rounded-2xl bg-white px-5 py-3 text-sm font-bold text-gray-900 opacity-80"
      >
        En cours de développement <span>→</span>
      </button>
      <div className="absolute -bottom-8 -right-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
    </section>
  )
}

