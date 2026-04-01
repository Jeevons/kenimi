import Link from 'next/link'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { API_URL } from '@/lib/api-url'
import { glassFormPanel } from '@/lib/design-tokens'
import { cn } from '@/lib/utils'

interface PatientDetail {
  id: string
  firstName: string
  lastName: string
  pathology: string | null
}

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>
}) {
  const { patientId } = await params
  const h = await headers()
  const res = await fetch(`${API_URL}/api/v1/patients/${patientId}`, {
    headers: { cookie: h.get('cookie') ?? '' },
    cache: 'no-store',
  })

  if (res.status === 404) notFound()
  if (!res.ok) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center bg-[#F9FAFB] px-4">
        <div className={cn('max-w-md p-6 text-center', glassFormPanel)}>
          <p className="text-sm text-red-600">
            Impossible de charger ce patient. Réessayez plus tard.
          </p>
          <Link
            href="/patients"
            className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
          >
            Retour à la liste
          </Link>
        </div>
      </main>
    )
  }

  const patient = (await res.json()) as PatientDetail

  return (
    <main className="min-h-full bg-[#F9FAFB] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/patients"
          className="mb-6 inline-flex text-sm font-medium text-blue-600 hover:underline"
        >
          ← Liste des patients
        </Link>

        <div className={cn('p-6 sm:p-8', glassFormPanel)}>
          <h1 className="text-2xl font-bold text-gray-900">
            {patient.firstName} {patient.lastName}
          </h1>
          {patient.pathology ? (
            <p className="mt-4 text-sm leading-relaxed text-gray-600">
              <span className="font-medium text-gray-800">Pathologie : </span>
              {patient.pathology}
            </p>
          ) : (
            <p className="mt-4 text-sm text-gray-500">Aucune pathologie renseignée.</p>
          )}
          <p className="mt-6 text-xs text-gray-400">
            Fiche détaillée (édition, archivage) — story 3.2.
          </p>
        </div>
      </div>
    </main>
  )
}
