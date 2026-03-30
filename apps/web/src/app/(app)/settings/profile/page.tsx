import { headers } from 'next/headers'
import { ProfileForm } from '@/components/organisms/ProfileForm'
import { ChangeEmailForm } from '@/components/organisms/ChangeEmailForm'
import { UserPreferencesForm } from '@/components/organisms/UserPreferencesForm'

async function getMeData() {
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

export default async function ProfileSettingsPage() {
  const data = await getMeData()
  const user = data?.user ?? null

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Paramètres du profil</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Gérez vos informations personnelles et vos préférences.
        </p>
      </div>

      <ProfileForm
        initialFirstName={user?.firstName ?? ''}
        initialLastName={user?.lastName ?? ''}
        initialRppsNumber={user?.rppsNumber ?? ''}
      />

      <ChangeEmailForm currentEmail={user?.email ?? ''} />

      <UserPreferencesForm initialPreferences={user?.preferences ?? {}} />
    </main>
  )
}
