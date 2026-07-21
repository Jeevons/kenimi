import { getServerSession } from '@/lib/server-session'
import { DashboardEditableGrid } from '@/components/organisms/dashboard/DashboardEditableGrid'
import type { DashboardData } from '@/components/organisms/dashboard/DashboardEditableGrid'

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
const CHART_BARS: DashboardData['chartBars'] = [
  { label: 'L',  height: 64,  active: false },
  { label: 'Ma', height: 88,  active: false },
  { label: 'Me', height: 144, active: true  },
  { label: 'J',  height: 72,  active: false },
  { label: 'V',  height: 112, active: false },
  { label: 'S',  height: 80,  active: false },
  { label: 'D',  height: 52,  active: false },
]

const MOCK_PATIENTS: DashboardData['patients'] = [
  { initials: 'JD', name: 'Jean Dupont',    exercise: 'Squat',              since: 'il y a 6j', color: 'bg-[#007AFF]/10', text: 'text-[#007AFF]' },
  { initials: 'MM', name: 'Marie Martin',   exercise: 'Développé couché',   since: 'il y a 4j', color: 'bg-violet-100',    text: 'text-violet-600' },
]

const MINI_BARS = [2, 4, 6, 10, 8, 12, 9, 11, 7, 9, 12]

// ── Page ──────────────────────────────────────────────────────
export default async function DashboardPage() {
  const session = await getServerSession()
  const { user, tenant } = session ?? { user: null, tenant: null }

  const isTrial    = tenant?.subscriptionStatus === 'trial'
  const daysLeft   = getTrialDaysLeft(tenant?.trialEndsAt ?? null)
  const isUrgent   = daysLeft <= 3

  // Reserved for when we re-enable the Dashboard header
  void getGreeting()
  void (user?.firstName ?? '')

  const dashboardData: DashboardData = {
    chartBars: CHART_BARS,
    patients: MOCK_PATIENTS,
    isTrial,
    isUrgent,
    daysLeft,
    monthLabel: 'Mars 2026',
    miniBars: MINI_BARS,
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto px-6 py-8 lg:px-8">
        <DashboardEditableGrid
          data={dashboardData}
          userEmail={user?.email ?? ''}
        />
        <div className="h-8" />
      </div>
    </div>
  )
}
