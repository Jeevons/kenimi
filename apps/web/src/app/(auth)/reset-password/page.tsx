import { Suspense } from 'react'
import { AuthSplitTemplate } from '@/components/templates/AuthSplitTemplate'
import { AuthSidePanel } from '@/components/organisms/AuthSidePanel'
import { BrandLogo } from '@/components/molecules/BrandLogo'
import { ResetPasswordForm } from '@/components/organisms/ResetPasswordForm'

export default function ResetPasswordPage() {
  return (
    <AuthSplitTemplate rightPanel={<AuthSidePanel />}>
      <BrandLogo className="mb-8" />
      <div className="animate-in fade-in duration-300">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-white/10" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </AuthSplitTemplate>
  )
}
