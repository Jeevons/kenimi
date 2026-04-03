import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PatientProfileClient } from "./PatientProfileClient";
import { API_URL } from "@/lib/api-url";
import { appCardSurface } from "@/lib/design-tokens";
import type { PatientDetail } from "@/lib/patients-types";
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
  const res = await fetch(`${API_URL}/api/v1/patients/${patientId}`, {
    headers: { cookie: h.get("cookie") ?? "" },
    cache: "no-store",
  });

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

  return (
    <main className="min-h-full bg-[#F9FAFB] px-6 py-8 lg:px-8">
      <PatientProfileClient patient={patient} currentUserId={session.user.id} />
    </main>
  );
}
