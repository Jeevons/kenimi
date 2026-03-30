import { headers } from 'next/headers'
import { Users, Zap, TrendingUp, CalendarDays, LayoutDashboard } from 'lucide-react'
import { TrialBanner } from '@/components/molecules/TrialBanner'

async function getDashboardData() {
  const reqHeaders = await headers()
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
    const res = await fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: { cookie: reqHeaders.get('cookie') ?? '' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Bon après-midi'
  return 'Bonsoir'
}

const STAT_CARDS: { label: string; icon: React.ElementType; color: string }[] = [
  { label: 'Patients actifs',             icon: Users,       color: 'bg-blue-50 text-blue-600' },
  { label: 'Sessions ce mois',            icon: CalendarDays, color: 'bg-green-50 text-green-600' },
  { label: '1RM moyen (tous patients)',   icon: TrendingUp,  color: 'bg-violet-50 text-violet-600' },
]

const QUICK_ACTIONS: { label: string; desc: string; icon: React.ElementType }[] = [
  { label: 'Nouveau patient',    desc: 'Disponible après Épic 3', icon: Users },
  { label: 'Nouvelle session',   desc: 'Disponible après Épic 4', icon: Zap },
]

export default async function DashboardPage() {
  const data = await getDashboardData()
  const user = data?.user ?? null
  const tenant = data?.tenant ?? null

  const greeting = getGreeting()
  const firstName = user?.firstName ?? ''
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const todayCapitalized = today.charAt(0).toUpperCase() + today.slice(1)

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex-1 p-8 lg:p-10 max-w-5xl mx-auto w-full space-y-8">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {greeting}{firstName ? `, ${firstName}` : ''} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">{todayCapitalized}</p>
        </div>

        {/* Bannière essai gratuit */}
        {tenant?.subscriptionStatus === 'trial' && tenant?.trialEndsAt && (
          <TrialBanner trialEndsAt={tenant.trialEndsAt} />
        )}

        {/* Raccourcis rapides */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Raccourcis
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {QUICK_ACTIONS.map(({ label, desc, icon: Icon }) => (
              <div
                key={label}
                className="bg-white border border-dashed border-gray-200 rounded-2xl p-5 flex items-center gap-4 opacity-50 cursor-not-allowed select-none"
              >
                <div className="p-2.5 bg-violet-50 rounded-xl flex-shrink-0">
                  <Icon className="w-5 h-5 text-violet-500" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 text-sm">{label}</p>
                  <p className="text-xs text-gray-400 truncate">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Statistiques */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Vue d&apos;ensemble
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {STAT_CARDS.map(({ label, icon: Icon, color }) => (
              <div
                key={label}
                className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-start justify-between mb-4">
                  <p className="text-xs text-gray-500 font-medium leading-tight">{label}</p>
                  <div className={`p-2 rounded-xl flex-shrink-0 ${color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <p className="text-3xl font-bold text-gray-200">—</p>
                <p className="text-[11px] text-gray-400 mt-1.5">Disponible prochainement</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sessions récentes */}
        <section>
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-violet-50 rounded-xl">
                  <CalendarDays className="w-4 h-4 text-violet-600" />
                </div>
                <h2 className="font-bold text-gray-900 text-sm">Sessions récentes</h2>
              </div>
              <span className="text-[11px] font-semibold bg-gray-100 text-gray-400 px-2.5 py-1 rounded-lg">
                Bientôt
              </span>
            </div>

            <div className="py-14 px-8 flex flex-col items-center justify-center text-center gap-3">
              <div className="p-4 bg-gray-50 rounded-full">
                <LayoutDashboard className="w-7 h-7 text-gray-200" />
              </div>
              <p className="text-sm font-medium text-gray-400">
                Les sessions récentes apparaîtront ici
              </p>
              <p className="text-xs text-gray-300 max-w-xs">
                Disponible une fois les Épics 3 (patients) et 4 (sessions 1RM) implémentés.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  )
}
