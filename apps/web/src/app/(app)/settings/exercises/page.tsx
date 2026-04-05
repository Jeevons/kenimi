import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ExerciseLibraryClient } from "./ExerciseLibraryClient";
import type { ExercisesListResponse } from "@/lib/exercise-types";
import { API_URL } from "@/lib/api-url";

export default async function ExercisesSettingsPage() {
  const h = await headers();
  const cookieHeader = h.get("cookie") ?? "";

  const res = await fetch(`${API_URL}/api/v1/exercises`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });

  if (res.status === 401 || res.status === 403) {
    redirect("/login");
  }

  if (!res.ok) notFound();

  const data: ExercisesListResponse = await res.json();

  return <ExerciseLibraryClient initialData={data} />;
}
