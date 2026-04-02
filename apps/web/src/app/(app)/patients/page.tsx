import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/server-session'
import { PatientsPageClient } from './PatientsPageClient'

export default async function PatientsPage() {
  const session = await getServerSession()
  if (!session?.user?.id) {
    redirect('/login')
  }

  return <PatientsPageClient currentUserId={session.user.id} />
}
