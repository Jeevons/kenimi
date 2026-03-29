import { headers, cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthSplitTemplate } from '@/components/templates/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/AuthSidePanel'
import { OtpVerificationForm } from '@/components/organisms/OtpVerificationForm'
import { BrandLogo } from '@/components/molecules/BrandLogo'
import { Suspense } from 'react'
import { verifyVerifyEmailToken } from '@/lib/verify-email-token'

async function getSession() {
  const reqHeaders = await headers()
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
    const res = await fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: {
        cookie: reqHeaders.get('cookie') ?? '',
      },
      cache: 'no-store',
    })
    
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export default async function VerifyEmailPage() {
  const session = await getSession()
  const cookieStore = await cookies()
  
  // Si déjà vérifié -> dashboard
  if (session?.user?.emailVerified) {
    redirect('/dashboard')
  }

  // On récupère le token sécurisé depuis le cookie HttpOnly
  const VERIFY_EMAIL_COOKIE = 'kenimi_verify_email_payload'
  const token = cookieStore.get(VERIFY_EMAIL_COOKIE)?.value
  const emailFromCookie = token ? verifyVerifyEmailToken(token) : null

  const emailToVerify = session?.user?.email ?? emailFromCookie

  // Si on n'a vraiment aucun email -> login
  if (!emailToVerify) {
    redirect('/login')
  }

  return (
    <AuthSplitTemplate rightPanel={<AuthSidePanel />}>
      <BrandLogo className="mb-8" />
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white/10" />}>
          <OtpVerificationForm email={emailToVerify} />
        </Suspense>
      </div>
    </AuthSplitTemplate>
  )
}
