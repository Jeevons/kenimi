import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NewSessionClient } from "./NewSessionClient";
import { API_URL } from "@/lib/api-url";
import { getServerSession } from "@/lib/server-session";
import type { PatientListItem } from "@/lib/patients-types";
import type { ExerciseDto } from "@/lib/exercise-types";
import type { UserPreferences } from "@kenimi/shared/schema";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user?.id) redirect("/login");

  const { patientId: prefillPatientId } = await searchParams;

  const h = await headers();
  const cookieHeader = h.get("cookie") ?? "";

  const [patientsRes, exercisesRes, meRes] = await Promise.all([
    fetch(`${API_URL}/api/v1/patients?limit=100&page=1&archive=all`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
    fetch(`${API_URL}/api/v1/exercises`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
    fetch(`${API_URL}/api/v1/users/me`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
  ]);

  // Redirection si la session a expiré (401 sur n'importe quelle ressource protégée)
  if (
    patientsRes.status === 401 ||
    exercisesRes.status === 401 ||
    meRes.status === 401
  ) {
    redirect("/login");
  }

  const patientsData = patientsRes.ok
    ? ((await patientsRes.json()) as { data: PatientListItem[] })
    : { data: [] };

  const exercisesData = exercisesRes.ok
    ? ((await exercisesRes.json()) as { globals: ExerciseDto[]; custom: ExerciseDto[] })
    : { globals: [], custom: [] };

  const me = meRes.ok ? await meRes.json() : null;
  const prefs = (me?.preferences ?? {}) as UserPreferences;
  const roundingStep = (prefs.roundingStep ?? 0.5) as 0.25 | 0.5 | 1.0 | 2.5;
  const defaultRER = prefs.defaultRER ?? 2;

  return (
    <main className="h-full overflow-y-auto bg-[#F9FAFB] px-6 py-8 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Nouvelle session</h1>
        <p className="mt-1 text-sm text-gray-500">
          Test unique — estimation du 1RM et calcul des zones d&apos;entraînement.
        </p>
      </div>

      <NewSessionClient
        patients={patientsData.data}
        exercises={exercisesData}
        prefillPatientId={prefillPatientId}
        roundingStep={roundingStep}
        defaultRER={defaultRER}
      />
    </main>
  );
}
