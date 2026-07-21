"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, LineChart, Plus } from "lucide-react";
import { ArchivePatientButton } from "./ArchivePatientButton";
import { EditPatientDialog } from "./EditPatientDialog";
import { ExerciseHistorySection } from "./ExerciseHistorySection";
import { PatientInfoCard } from "@/components/organisms/PatientInfoCard";
import { PatientProfileHeader } from "@/components/organisms/PatientProfileHeader";
import { fadeIn, slideUp } from "@/lib/animations";
import { appCardSurface } from "@/lib/design-tokens";
import type {
  ExerciseHistoryGroup,
  PatientDetail,
} from "@/lib/patients-types";
import { cn } from "@/lib/utils";

export interface PatientProfileClientProps {
  patient: PatientDetail;
  currentUserId: string;
  exercisesHistory: ExerciseHistoryGroup[];
}

function formatSessionDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fr-FR", { dateStyle: "medium" });
  } catch {
    return "—";
  }
}

export function PatientProfileClient({
  patient,
  currentUserId,
  exercisesHistory,
}: PatientProfileClientProps) {
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="mx-auto w-full min-w-0 space-y-6">
      <Link
        href="/patients"
        className="inline-flex text-sm font-medium text-blue-600 hover:underline"
      >
        ← Liste des patients
      </Link>

      <EditPatientDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        patient={patient}
        currentUserId={currentUserId}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr] lg:items-start">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <PatientProfileHeader
            patient={patient}
            currentUserId={currentUserId}
            onEditClick={() => setEditOpen(true)}
            archiveSlot={<ArchivePatientButton patient={patient} />}
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col self-stretch lg:col-start-2 lg:row-start-1">
          <PatientInfoCard patient={patient} />
        </div>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <motion.section
            className={cn("p-5 sm:p-6", appCardSurface)}
            variants={slideUp}
            initial="hidden"
            animate="visible"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <LineChart className="h-4 w-4 text-blue-600" aria-hidden />
              Évolution du 1RM
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Les graphiques d&apos;évolution seront disponibles après votre
              première session de testing.
            </p>
          </motion.section>

          <ExerciseHistorySection history={exercisesHistory} />
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          <motion.section
            className={cn("p-5 sm:p-6", appCardSurface)}
            variants={slideUp}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              className="flex items-center gap-2 text-sm font-semibold text-gray-900"
              variants={fadeIn}
            >
              <CalendarDays
                className="h-4 w-4 shrink-0 text-amber-600"
                aria-hidden
              />
              Planning des sessions
            </motion.div>
            <div className="mt-5">
              <h3 className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Dernière session
              </h3>
              <dl className="mt-3 space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-gray-500">Date</dt>
                  <dd className="text-gray-800">
                    {formatSessionDate(patient.lastSessionDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500">
                    Exercice
                  </dt>
                  <dd className="text-gray-800">
                    {patient.lastSessionExercise?.trim()
                      ? patient.lastSessionExercise
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-500">
                    Total sessions
                  </dt>
                  <dd className="text-gray-800">{patient.totalSessions}</dd>
                </div>
              </dl>
              <Link
                href={`/sessions/new?patientId=${patient.id}`}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0066CC]"
              >
                <Plus className="h-4 w-4" />
                Nouvelle session
              </Link>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
