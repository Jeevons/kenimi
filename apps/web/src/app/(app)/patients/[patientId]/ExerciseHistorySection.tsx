"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Activity, ExternalLink, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { slideUp } from "@/lib/animations";
import { appCardSurface } from "@/lib/design-tokens";
import type { ExerciseHistoryGroup } from "@/lib/patients-types";
import { cn } from "@/lib/utils";

interface ExerciseHistorySectionProps {
  history: ExerciseHistoryGroup[];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

function formatVariation(kg: number | null, pct: number | null): string {
  if (kg === null) return "—";
  const sign = kg >= 0 ? "+" : "";
  if (pct === null) return `${sign}${kg.toFixed(2)} kg`;
  return `${sign}${kg.toFixed(2)} kg (${sign}${pct.toFixed(1)} %)`;
}

function variationClass(kg: number | null): string {
  if (kg === null) return "text-gray-400";
  return kg > 0
    ? "text-emerald-600 font-medium"
    : kg < 0
      ? "text-red-500 font-medium"
      : "text-gray-500";
}

export function ExerciseHistorySection({
  history,
}: ExerciseHistorySectionProps) {
  if (history.length === 0) {
    return (
      <motion.section
        className={cn("p-5 sm:p-6", appCardSurface)}
        variants={slideUp}
        initial="hidden"
        animate="visible"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <Activity className="h-4 w-4 text-emerald-600" aria-hidden />
          Historique par exercice
        </div>
        <p className="mt-3 text-sm text-gray-500">
          Aucune session de testing pour l&apos;instant.
        </p>
        <Button
          type="button"
          className="mt-4 rounded-xl bg-[#007AFF] text-white hover:bg-[#0066CC]"
          disabled
          aria-disabled
        >
          <Play className="h-4 w-4" aria-hidden />
          Nouvelle session
        </Button>
      </motion.section>
    );
  }

  return (
    <motion.section
      className="space-y-4"
      variants={slideUp}
      initial="hidden"
      animate="visible"
    >
      <div className="flex items-center gap-2 px-1 text-sm font-semibold text-gray-900">
        <Activity className="h-4 w-4 text-emerald-600" aria-hidden />
        Historique par exercice
      </div>

      {history.map((group) => (
        <div
          key={group.exerciseId}
          className={cn("p-4 sm:p-5", appCardSurface)}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-900">
              {group.exerciseName}
            </span>
            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
              {group.sessionCount} session{group.sessionCount > 1 ? "s" : ""}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="py-1.5 pr-3 font-medium text-gray-500">
                    Date
                  </th>
                  <th className="py-1.5 pr-3 font-medium text-gray-500">
                    Mode
                  </th>
                  <th className="py-1.5 pr-3 font-medium text-gray-500">
                    1RM estimé
                  </th>
                  <th className="py-1.5 pr-3 font-medium text-gray-500">
                    Variation
                  </th>
                  <th
                    className="py-1.5 font-medium text-gray-500"
                    aria-label="Actions"
                  />
                </tr>
              </thead>
              <tbody>
                {group.sessions.map((session) => (
                  <tr
                    key={session.sessionId}
                    className="border-b border-gray-50 last:border-0"
                  >
                    <td className="py-2 pr-3 text-gray-700">
                      {formatDate(session.sessionDate)}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={cn(
                          "inline-block rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                          session.mode === "single"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-purple-50 text-purple-700",
                        )}
                      >
                        {session.mode === "single" ? "Unique" : "Multiples"}
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-medium text-gray-900">
                      {parseFloat(session.oneRMRounded).toFixed(2)} kg
                    </td>
                    <td
                      className={cn(
                        "py-2 pr-3",
                        variationClass(session.variationKg),
                      )}
                    >
                      {formatVariation(
                        session.variationKg,
                        session.variationPct,
                      )}
                    </td>
                    <td className="py-2 text-right">
                      <Link
                        href={`/sessions/${session.sessionId}`}
                        className="inline-flex items-center gap-1 text-[#007AFF] hover:underline"
                      >
                        Voir le détail{" "}
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </motion.section>
  );
}
