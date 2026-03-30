import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthSplitTemplate } from '@/components/templates/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/AuthSidePanel'
import { BrandLogo } from '@/components/molecules/BrandLogo'
import { ForgotPasswordForm } from '@/components/organisms/ForgotPasswordForm'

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

export default async function ForgotPasswordPage() {
  const session = await getSession()
  if (session?.user?.emailVerified) redirect('/dashboard')

  return (
    <AuthSplitTemplate rightPanel={<AuthSidePanel />}>
      <BrandLogo className="mb-8" />
      <div className="animate-in fade-in duration-300">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-white/10" />}>
          <ForgotPasswordForm />
        </Suspense>
      </div>
    </AuthSplitTemplate>
  )
}
