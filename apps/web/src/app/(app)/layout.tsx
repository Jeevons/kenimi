import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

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
    <div className="min-h-screen bg-[#F5F7FA]">
      {children}
    </div>
  )
}
