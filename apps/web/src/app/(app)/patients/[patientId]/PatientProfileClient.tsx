"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Activity, LineChart, Play } from "lucide-react";
import { ArchivePatientButton } from "./ArchivePatientButton";
import { EditPatientDialog } from "./EditPatientDialog";
import { PatientInfoCard } from "@/components/organisms/PatientInfoCard";
import { PatientProfileHeader } from "@/components/organisms/PatientProfileHeader";
import { Button } from "@/components/ui/button";
import { fadeIn, slideUp } from "@/lib/animations";
import { glassFormPanel } from "@/lib/design-tokens";
import type { PatientDetail } from "@/lib/patients-types";
import { cn } from "@/lib/utils";

export interface PatientProfileClientProps {
  patient: PatientDetail;
  currentUserId: string;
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
}: PatientProfileClientProps) {
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link
        href="/patients"
        className="inline-flex text-sm font-medium text-blue-600 hover:underline"
      >
        ← Liste des patients
      </Link>

      <PatientProfileHeader
        patient={patient}
        currentUserId={currentUserId}
        onEditClick={() => setEditOpen(true)}
        archiveSlot={<ArchivePatientButton patient={patient} />}
      />

      <EditPatientDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        patient={patient}
        currentUserId={currentUserId}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <motion.section
            className={cn("rounded-2xl p-5 sm:p-6", glassFormPanel)}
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

          <motion.section
            className={cn("rounded-2xl p-5 sm:p-6", glassFormPanel)}
            variants={slideUp}
            initial="hidden"
            animate="visible"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <Activity className="h-4 w-4 text-emerald-600" aria-hidden />
              Sessions récentes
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
        </div>

        <div className="space-y-6">
          <PatientInfoCard patient={patient} />

          <motion.div
            className={cn("rounded-2xl p-5 sm:p-6", glassFormPanel)}
            variants={slideUp}
            initial="hidden"
            animate="visible"
          >
            <motion.h2
              className="text-sm font-semibold text-gray-900"
              variants={fadeIn}
            >
              Dernière session
            </motion.h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-gray-500">Date</dt>
                <dd className="text-gray-800">
                  {formatSessionDate(patient.lastSessionDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Exercice</dt>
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
          </motion.div>
        </div>
      </div>
    </div>
  );
}
