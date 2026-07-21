import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PatientProfileClient } from "./PatientProfileClient";
import { API_URL } from "@/lib/api-url";
import { appCardSurface } from "@/lib/design-tokens";
import type { ExerciseHistoryGroup, PatientDetail } from "@/lib/patients-types";
import { getServerSession } from "@/lib/server-session";
import { cn } from "@/lib/utils";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const { patientId } = await params;
  const h = await headers();
  const cookieHeader = h.get("cookie") ?? "";
  const [res, historyRes] = await Promise.all([
    fetch(`${API_URL}/api/v1/patients/${patientId}`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
    fetch(`${API_URL}/api/v1/patients/${patientId}/exercises-history`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
  ]);

  if (res.status === 404 || res.status === 400) notFound();
  if (!res.ok) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center bg-[#F9FAFB] px-6 lg:px-8">
        <div className={cn("max-w-md p-6 text-center", appCardSurface)}>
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
    );
  }

  const patient = (await res.json()) as PatientDetail;
  let exercisesHistory: ExerciseHistoryGroup[] = [];
  if (historyRes.ok) {
    try {
      exercisesHistory = (await historyRes.json()) as ExerciseHistoryGroup[];
    } catch {
      // Réponse non-JSON (ex: 500 HTML) — on affiche l'état vide plutôt que de crasher
    }
  }

  return (
    <main className="min-h-full bg-[#F9FAFB] px-6 py-8 lg:px-8">
      <PatientProfileClient
        patient={patient}
        currentUserId={session.user.id}
        exercisesHistory={exercisesHistory}
      />
    </main>
  );
}
