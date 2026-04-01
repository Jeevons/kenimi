import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthSplitTemplate } from '@/components/templates/auth/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/auth/AuthSidePanel'
import { OtpVerificationForm } from '@/components/organisms/auth/OtpVerificationForm'
import { BrandLogo } from '@/components/molecules/header/BrandLogo'
import { Suspense } from 'react'
import { verifyVerifyEmailToken } from '@/lib/verify-email-token'
import { getServerSession } from '@/lib/server-session'

export default async function VerifyEmailPage() {
  const session = await getServerSession()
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
