import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/organisms/AppHeader'

async function getSession() {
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

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()

  if (!session?.user) {
    redirect('/login')
  }

  if (!session.user.emailVerified) {
    redirect('/verify-email')
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#F9FAFB]">
      <AppHeader user={session.user} />
      <div className="flex-1 overflow-hidden">
        {children}
      </div>
    </div>
  )
}
