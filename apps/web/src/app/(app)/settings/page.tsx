import { headers } from 'next/headers'
import { User, Mail, KeyRound, SlidersHorizontal, AlertTriangle } from 'lucide-react'
import { ProfileForm } from '@/components/organisms/ProfileForm'
import { ChangeEmailForm } from '@/components/organisms/ChangeEmailForm'
import { ChangePasswordForm } from '@/components/organisms/ChangePasswordForm'
import { UserPreferencesForm } from '@/components/organisms/UserPreferencesForm'
import { SectionCard } from '@/components/ui/SectionCard'
import { UserAvatar } from '@/components/atoms/UserAvatar'
import { DeleteAccountSection } from '@/components/organisms/DeleteAccountSection'
import { SettingsNav } from '@/components/organisms/SettingsNav'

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

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F9FAFB]">
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 shadow-sm max-w-md">
          <p className="text-sm text-red-600 font-medium">
            Impossible de charger vos informations. Veuillez rafraîchir la page.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full bg-[#F9FAFB] overflow-hidden">

      {/* ── Settings sub-sidebar ── */}
      <aside className="w-[340px] bg-white border-r border-gray-200 flex flex-col p-8 flex-shrink-0">
        <div className="space-y-6">
          <header>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Paramètres du compte</h1>
            <p className="mt-2 text-sm text-[#64748B]">
              Gérez vos informations personnelles, et vos préférences.
            </p>
          </header>

          <div className="space-y-4">
            <UserAvatar firstName={user.firstName} lastName={user.lastName} />
            <div>
              <h2 className="text-lg font-bold text-gray-900 leading-tight break-all">
                {user.email}
              </h2>
              <p className="text-xs text-[#64748B] mt-1 font-medium">
                Utilisateur depuis {new Date().getFullYear()}
              </p>
            </div>
          </div>

          <div className="flex items-center p-1.5 bg-gray-50 rounded-xl border border-gray-100">
            <span className="text-[10px] font-mono text-gray-400 px-2 uppercase truncate">
              RPPS: {user.rppsNumber || 'Non renseigné'}
            </span>
          </div>
        </div>

        <div className="mt-10">
          <SettingsNav />
        </div>
      </aside>

      {/* ── Main scrollable content ── */}
      <main className="flex-1 overflow-y-auto scroll-smooth p-8 md:p-12 lg:p-16">
        <div className="max-w-3xl mx-auto space-y-10">

          <div id="section-profil">
            <SectionCard
              iconColorClass="bg-violet-50 text-violet-600"
              title="Informations personnelles"
              icon={<User className="w-5 h-5" />}
            >
              <ProfileForm
                initialFirstName={user.firstName ?? ''}
                initialLastName={user.lastName ?? ''}
                initialRppsNumber={user.rppsNumber ?? ''}
              />
            </SectionCard>
          </div>

          <div id="section-email">
            <SectionCard
              iconColorClass="bg-blue-50 text-blue-600"
              title="Adresse e-mail"
              icon={<Mail className="w-5 h-5" />}
            >
              <ChangeEmailForm currentEmail={user.email ?? ''} />
            </SectionCard>
          </div>

          <div id="section-password">
            <SectionCard
              iconColorClass="bg-green-50 text-green-600"
              title="Mot de passe"
              icon={<KeyRound className="w-5 h-5" />}
            >
              <ChangePasswordForm />
            </SectionCard>
          </div>

          <div id="section-preferences">
            <SectionCard
              iconColorClass="bg-amber-50 text-amber-600"
              title="Préférences de l'application"
              icon={<SlidersHorizontal className="w-5 h-5" />}
            >
              <UserPreferencesForm initialPreferences={user.preferences ?? {}} />
            </SectionCard>
          </div>

          <div id="section-danger">
            <SectionCard
              iconColorClass="bg-red-50 text-red-600"
              title="Zone de danger"
              icon={<AlertTriangle className="w-5 h-5" />}
            >
              <DeleteAccountSection />
            </SectionCard>
          </div>

          <div className="h-20" />
        </div>
      </main>
    </div>
  )
}
