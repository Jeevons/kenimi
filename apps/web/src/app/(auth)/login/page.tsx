import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthSplitTemplate } from '@/components/templates/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/AuthSidePanel'
import { LoginForm } from '@/components/organisms/LoginForm'
import { BrandLogo } from '@/components/molecules/BrandLogo'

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

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getSession()
  const params = await searchParams
  const callbackUrl = typeof params.callbackUrl === 'string' ? params.callbackUrl : '/dashboard'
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
