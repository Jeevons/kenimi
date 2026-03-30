import { ChangePasswordForm } from '@/components/organisms/ChangePasswordForm'

export default function SecuritySettingsPage() {
  return (
    <div className="h-full overflow-y-auto">
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Paramètres de sécurité</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Gérez votre mot de passe et la sécurité de votre compte.
        </p>
      </div>

      <ChangePasswordForm />
    </main>
    </div>
  )
}
