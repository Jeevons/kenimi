import { headers } from 'next/headers'
import { User } from 'lucide-react'
import { DashboardSessionsMock } from '@/components/organisms/DashboardSessionsMock'

// ── Types ─────────────────────────────────────────────────────
interface SessionData {
  user: {
    firstName: string | null
    lastName: string | null
    email: string
  } | null
  tenant: {
    subscriptionStatus: string
    trialEndsAt: string | null
  } | null
}

// ── Data fetching ─────────────────────────────────────────────
async function getDashboardData(): Promise<SessionData> {
  const reqHeaders = await headers()
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
    const res = await fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: { cookie: reqHeaders.get('cookie') ?? '' },
      cache: 'no-store',
    })
    if (!res.ok) return { user: null, tenant: null }
    return await res.json()
  } catch {
    return { user: null, tenant: null }
  }
}

// ── Helpers ───────────────────────────────────────────────────
function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Bon après-midi'
  return 'Bonsoir'
}

function getTrialDaysLeft(trialEndsAt: string | null): number {
  if (!trialEndsAt) return 0
  return Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86_400_000))
}

// ── Mock chart data ───────────────────────────────────────────
const CHART_BARS: { label: string; height: number; active: boolean }[] = [
  { label: 'L',  height: 64,  active: false },
  { label: 'Ma', height: 88,  active: false },
  { label: 'Me', height: 144, active: true  },
  { label: 'J',  height: 72,  active: false },
  { label: 'V',  height: 112, active: false },
  { label: 'S',  height: 80,  active: false },
  { label: 'D',  height: 52,  active: false },
]

const MOCK_PATIENTS = [
  { initials: 'JD', name: 'Jean Dupont',    exercise: 'Squat',              since: 'il y a 6j', color: 'bg-[#007AFF]/10', text: 'text-[#007AFF]' },
  { initials: 'MM', name: 'Marie Martin',   exercise: 'Développé couché',   since: 'il y a 4j', color: 'bg-violet-100',    text: 'text-violet-600' },
]

const MINI_BARS = [2, 4, 6, 10, 8, 12, 9, 11, 7, 9, 12]

// ── Page ──────────────────────────────────────────────────────
export default async function DashboardPage() {
  const data = await getDashboardData()
  const { user, tenant } = data

  const greeting   = getGreeting()
  const firstName  = user?.firstName ?? ''
  const isTrial    = tenant?.subscriptionStatus === 'trial'
  const daysLeft   = getTrialDaysLeft(tenant?.trialEndsAt ?? null)
  const isUrgent   = daysLeft <= 3

  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-8 lg:p-10 max-w-[1400px] mx-auto">

        {/* ── Page header ──────────────────────────────────── */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {greeting}{firstName ? `, ${firstName}` : ''} 👋
          </h1>
          <p className="text-sm text-gray-400 mt-1 capitalize">{today}</p>
        </div>

        {/* ── Main grid ────────────────────────────────────── */}
        <div className="grid grid-cols-12 gap-6">

          {/* ════════ Left column (7/12) ════════ */}
          <div className="col-span-12 lg:col-span-7 space-y-6">

            {/* ── Card : Progression 1RM (chart mock) ── */}
            <div className="bg-white rounded-[2rem] p-8 shadow-sm">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="bg-gray-100 p-2 rounded-xl text-lg select-none">📈</div>
                  <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Progression 1RM</h2>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-full px-4 py-1 text-xs font-medium text-gray-500 cursor-default select-none">
                  Cette semaine
                </div>
              </div>
              <p className="text-sm text-gray-400 mb-10 max-w-xs">
                Évolution du meilleur 1RM estimé sur vos sessions de la semaine.
              </p>

              {/* Chart area */}
              <div className="flex items-end h-44 relative">
                {/* Big stat left */}
                <div className="absolute left-0 bottom-10 z-10 pointer-events-none">
                  <span className="text-5xl font-bold text-gray-900 leading-none">+12 kg</span>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed max-w-[110px]">
                    Progression moy.<br />vs session précédente
                  </p>
                </div>

                {/* Bars */}
                <div className="flex-1 flex justify-around items-end ml-[168px]">
                  {CHART_BARS.map(({ label, height, active }) => (
                    <div key={label} className="flex flex-col items-center gap-3">
                      {active ? (
                        <div className="relative flex flex-col items-center">
                          {/* Tooltip */}
                          <div className="absolute -top-8 bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap shadow-lg">
                            145 kg
                          </div>
                          {/* Pill container */}
                          <div
                            className="w-10 bg-gray-50 rounded-3xl relative flex justify-center"
                            style={{ height }}
                          >
                            <div className="w-0.5 h-full bg-gray-200 rounded-full absolute" />
                            <div
                              className="absolute w-3.5 h-3.5 bg-[#1A1C2E] rounded-full border-2 border-white shadow"
                              style={{ top: height * 0.25 }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div
                          className="w-0.5 bg-gray-100 rounded-full relative flex justify-center"
                          style={{ height }}
                        >
                          <div className="absolute -top-1.5 w-3 h-3 bg-blue-200 rounded-full" />
                        </div>
                      )}

                      <span
                        className={[
                          'w-8 h-8 flex items-center justify-center rounded-full text-xs font-semibold transition-colors',
                          active
                            ? 'bg-[#1A1C2E] text-white'
                            : 'bg-gray-100 text-gray-500',
                        ].join(' ')}
                      >
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Bottom grid ── */}
            <div className="grid grid-cols-2 gap-6">

              {/* Patients récents */}
              <div className="bg-white rounded-[2rem] p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-gray-900">Patients récents</h3>
                  <span className="text-xs text-gray-300 cursor-not-allowed select-none">Voir tous</span>
                </div>
                <div className="space-y-4">
                  {MOCK_PATIENTS.map(({ initials, name, exercise, since, color, text }) => (
                    <div key={name} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full ${color} flex items-center justify-center ${text} text-sm font-bold flex-shrink-0`}>
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900 leading-tight">{name}</p>
                          <p className="text-xs text-gray-400">{exercise} · <span className="text-gray-300">{since}</span></p>
                        </div>
                      </div>
                      <button
                        disabled
                        title="Disponible après Épic 3"
                        className="w-8 h-8 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-center text-gray-300 cursor-not-allowed"
                      >
                        <User className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trial / upgrade card */}
              {isTrial ? (
                <div
                  className={[
                    'rounded-[2rem] p-6 flex flex-col justify-between relative overflow-hidden',
                    isUrgent
                      ? 'bg-gradient-to-br from-red-500 to-orange-400'
                      : 'bg-gradient-to-br from-amber-400 to-orange-500',
                  ].join(' ')}
                >
                  <div className="relative z-10">
                    <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">
                      Période d&apos;essai
                    </p>
                    <h3 className="font-bold text-white text-lg leading-tight">
                      {daysLeft === 0
                        ? 'Expire aujourd\'hui'
                        : `${daysLeft} jour${daysLeft > 1 ? 's' : ''} restant${daysLeft > 1 ? 's' : ''}`}
                    </h3>
                    <p className="text-white/70 text-xs mt-2">
                      Passez à l&apos;abonnement complet pour conserver l&apos;accès.
                    </p>
                  </div>
                  <button
                    disabled
                    className="relative z-10 w-full bg-white text-gray-900 text-sm font-bold py-3 rounded-2xl flex items-center justify-between px-5 mt-4 cursor-not-allowed opacity-80"
                  >
                    S&apos;abonner
                    <span>→</span>
                  </button>
                  <div className="absolute -bottom-8 -right-8 w-28 h-28 bg-white/10 rounded-full blur-2xl" />
                </div>
              ) : (
                <div className="rounded-[2rem] p-6 flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-[#007AFF] to-[#5856D6]">
                  <div className="relative z-10">
                    <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">
                      À venir
                    </p>
                    <h3 className="font-bold text-white text-lg leading-tight">
                      Fonctionnalités prochaines
                    </h3>
                    <p className="text-white/70 text-xs mt-2 leading-relaxed">
                      Gestion patients, sessions 1RM, graphiques de progression — disponibles dans les prochains épics.
                    </p>
                  </div>
                  <button
                    disabled
                    className="relative z-10 w-full bg-white text-gray-900 text-sm font-bold py-3 rounded-2xl flex items-center justify-between px-5 mt-4 cursor-not-allowed opacity-80"
                  >
                    En cours de développement
                    <span>→</span>
                  </button>
                  <div className="absolute -bottom-8 -right-8 w-28 h-28 bg-white/10 rounded-full blur-2xl" />
                </div>
              )}
            </div>

          </div>

          {/* ════════ Right column (5/12) ════════ */}
          <div className="col-span-12 lg:col-span-5 space-y-6">

            {/* ── Sessions récentes ── */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900">Sessions récentes</h3>
                <span className="text-sm text-gray-300 cursor-not-allowed select-none">Voir toutes</span>
              </div>
              <DashboardSessionsMock />
            </div>

            {/* ── Statistiques ── */}
            <div className="bg-white rounded-[2rem] p-8 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold text-gray-900">Statistiques</h3>
                <div className="text-xs text-gray-300 flex items-center gap-1.5 select-none">
                  <span>Mars 2026</span>
                </div>
              </div>

              {/* 3 stats */}
              <div className="flex gap-0 divide-x divide-gray-100">
                <div className="flex-1 pr-6">
                  <p className="text-xs text-gray-400 mb-1">Patients actifs</p>
                  <p className="text-4xl font-bold text-gray-200">—</p>
                </div>
                <div className="flex-1 px-6">
                  <p className="text-xs text-gray-400 mb-1">Sessions ce mois</p>
                  <p className="text-4xl font-bold text-[#007AFF]/30">—</p>
                </div>
                <div className="flex-1 pl-6">
                  <p className="text-xs text-gray-400 mb-1">1RM moyen (kg)</p>
                  <p className="text-4xl font-bold text-gray-200">—</p>
                </div>
              </div>

              {/* Mini decorative bar chart */}
              <div className="flex items-end gap-1 h-12 mt-8">
                {MINI_BARS.map((h, i) => {
                  const maxH = Math.max(...MINI_BARS)
                  const pct = (h / maxH) * 100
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
              <p className="text-[11px] text-gray-300 text-center mt-3">
                Données disponibles après Épics 3 &amp; 4
              </p>
            </div>

          </div>
        </div>

        {/* Bottom padding */}
        <div className="h-8" />
      </div>
    </div>
  )
}
