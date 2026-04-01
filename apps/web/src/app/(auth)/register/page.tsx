'use client'

import { useState } from 'react'
import { AuthSplitTemplate } from '@/components/templates/auth/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/auth/AuthSidePanel'
import { RegisterForm } from '@/components/organisms/auth/RegisterForm'
import { OtpVerificationForm } from '@/components/organisms/auth/OtpVerificationForm'
import { BrandLogo } from '@/components/molecules/header/BrandLogo'

type View = 'form' | 'otp'

export default function RegisterPage() {
  const [view, setView] = useState<View>('form')
  const [email, setEmail] = useState('')

  const handleSuccess = (registeredEmail: string) => {
    setEmail(registeredEmail)
    setView('otp')
  }

  return (
    <AuthSplitTemplate rightPanel={<AuthSidePanel />}>
      <BrandLogo className="mb-8" />
      <div key={view} className="animate-in fade-in duration-300">
        {view === 'form' ? (
          <RegisterForm onSuccess={handleSuccess} />
        ) : (
          <OtpVerificationForm email={email} />
        )}
      </div>
    </AuthSplitTemplate>
  )
}
