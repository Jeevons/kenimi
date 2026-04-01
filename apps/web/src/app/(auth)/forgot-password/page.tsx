import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthSplitTemplate } from '@/components/templates/auth/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/auth/AuthSidePanel'
import { BrandLogo } from '@/components/molecules/header/BrandLogo'
import { ForgotPasswordForm } from '@/components/organisms/auth/ForgotPasswordForm'
import { getServerSession } from '@/lib/server-session'

export default async function ForgotPasswordPage() {
  const session = await getServerSession()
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
