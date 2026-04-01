import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/organisms/AppHeader'
import { getServerSession } from '@/lib/server-session'
import { DashboardCustomizationProvider } from '@/components/providers/DashboardCustomizationProvider'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession()

  if (!session?.user) {
    redirect('/login')
  }

  if (!session.user.emailVerified) {
    redirect('/verify-email')
  }

  return (
    <DashboardCustomizationProvider>
      <div className="flex flex-col h-screen overflow-hidden bg-[#F9FAFB]">
        <AppHeader user={session.user} />
        <div className="min-w-0 flex-1 overflow-hidden">
          {children}
        </div>
      </div>
    </DashboardCustomizationProvider>
  )
}
