import { User, Mail, KeyRound, SlidersHorizontal, AlertTriangle } from 'lucide-react'
import { ProfileForm } from '@/components/organisms/settings/ProfileForm'
import { ChangeEmailForm } from '@/components/organisms/settings/ChangeEmailForm'
import { ChangePasswordForm } from '@/components/organisms/settings/ChangePasswordForm'
import { UserPreferencesForm } from '@/components/organisms/settings/UserPreferencesForm'
import { DeleteAccountSection } from '@/components/organisms/settings/DeleteAccountSection'
import { SettingsNavAside } from '@/components/organisms/settings/SettingsNavAside'
import { getServerSession } from '@/lib/server-session'
import { SettingsHeader } from '@/components/molecules/SettingsHeader'
import { SettingsPageLayout } from '@/components/organisms/SettingsPageLayout'
import { SettingsSections } from '@/components/organisms/SettingsSections'

export default async function ProfileSettingsPage() {
  const session = await getServerSession()
  const user = session?.user ?? null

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
    <main className="h-full min-w-0 w-full overflow-y-auto overflow-x-clip bg-[#F9FAFB] scroll-smooth">
      <div className="mx-auto flex min-h-full min-w-0 w-full max-w-6xl flex-col px-3 py-7 sm:px-6 sm:py-10 lg:px-10">
        <SettingsPageLayout
          nav={
            <div className="space-y-4">
              <SettingsHeader user={user} />
              <SettingsNavAside />
            </div>
          }
        >
          <SettingsSections
            sections={[
              {
                id: 'section-profil',
                title: 'Informations personnelles',
                iconColorClass: 'bg-violet-50 text-violet-600',
                icon: <User className="h-5 w-5" />,
                content: (
                  <ProfileForm
                    initialFirstName={user.firstName ?? ''}
                    initialLastName={user.lastName ?? ''}
                    initialRppsNumber={user.rppsNumber ?? ''}
                  />
                ),
              },
              {
                id: 'section-email',
                title: 'Adresse e-mail',
                iconColorClass: 'bg-blue-50 text-blue-600',
                icon: <Mail className="h-5 w-5" />,
                content: <ChangeEmailForm currentEmail={user.email ?? ''} />,
              },
              {
                id: 'section-password',
                title: 'Mot de passe',
                iconColorClass: 'bg-green-50 text-green-600',
                icon: <KeyRound className="h-5 w-5" />,
                content: <ChangePasswordForm />,
              },
              {
                id: 'section-preferences',
                title: "Préférences de l'application",
                iconColorClass: 'bg-amber-50 text-amber-600',
                icon: <SlidersHorizontal className="h-5 w-5" />,
                content: <UserPreferencesForm initialPreferences={user.preferences ?? {}} />,
              },
              {
                id: 'section-danger',
                title: 'Zone de danger',
                iconColorClass: 'bg-red-50 text-red-600',
                icon: <AlertTriangle className="h-5 w-5" />,
                content: <DeleteAccountSection />,
              },
            ]}
          />
        </SettingsPageLayout>
      </div>
    </main>
  )
}
