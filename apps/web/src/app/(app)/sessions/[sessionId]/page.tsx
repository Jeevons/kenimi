import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SessionDetailView } from "@/components/organisms/sessions/SessionDetailView";
import { API_URL } from "@/lib/api-url";
import { getServerSession } from "@/lib/server-session";
import type { SessionDetailDto } from "@/lib/session-types";
import { appCardSurface } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const session = await getServerSession();
  if (!session?.user?.id) redirect("/login");

  const { sessionId } = await params;
  const h = await headers();
  const cookieHeader = h.get("cookie") ?? "";

  const res = await fetch(`${API_URL}/api/v1/sessions/${sessionId}`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });

  if (res.status === 404 || res.status === 400) notFound();

  if (!res.ok) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center bg-[#F9FAFB] px-6 lg:px-8">
        <div className={cn("max-w-md p-6 text-center", appCardSurface)}>
          <p className="text-sm text-red-600">
            Impossible de charger cette session. Réessayez plus tard.
          </p>
          <Link
            href="/patients"
            className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
          >
            Retour à la liste des patients
          </Link>
        </div>
      </main>
    );
  }

  const data = (await res.json()) as SessionDetailDto;

  return (
    <main className="min-h-full bg-[#F9FAFB] px-6 py-8 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Session</h1>
          <p className="mt-1 text-sm text-gray-500">Résultats en lecture seule</p>
        </div>
        <Link
          href="/patients"
          className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Retour aux patients
        </Link>
      </div>

      <SessionDetailView data={data} />
    </main>
  );
}
