import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthSplitTemplate } from '@/components/templates/auth/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/auth/AuthSidePanel'
import { LoginForm } from '@/components/organisms/auth/LoginForm'
import { BrandLogo } from '@/components/molecules/header/BrandLogo'
import { getServerSession } from '@/lib/server-session'

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getServerSession()
  const params = await searchParams
  const rawCallback = typeof params.callbackUrl === 'string' ? params.callbackUrl : '/dashboard'
  const callbackUrl = rawCallback.startsWith('/') && !rawCallback.startsWith('//') ? rawCallback : '/dashboard'
  const passwordReset = params.passwordReset === 'true'

  if (session?.user?.emailVerified) {
    redirect(callbackUrl)
  }

  return (
    <AuthSplitTemplate rightPanel={<AuthSidePanel />}>
      <BrandLogo className="mb-8" />
      {passwordReset && (
        <div className="mb-5 rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700">
          Mot de passe mis à jour avec succès. Connectez-vous avec votre nouveau mot de passe.
        </div>
      )}
      <div className="animate-in fade-in duration-300">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white/10" />}>
          <LoginForm />
        </Suspense>
      </div>
    </AuthSplitTemplate>
  )
}
