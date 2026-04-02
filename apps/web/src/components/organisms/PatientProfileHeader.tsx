"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fadeIn, slideUp } from "@/lib/animations";
import { computeAge } from "@/lib/patient-age";
import { cn } from "@/lib/utils";
import type { PatientDetail } from "@/lib/patients-types";

const GENDER_LABEL: Record<string, string> = {
  male: "Homme",
  female: "Femme",
  other: "Autre",
  not_specified: "Préfère ne pas préciser",
};

function initials(first: string, last: string): string {
  const a = first.trim().charAt(0);
  const b = last.trim().charAt(0);
  return `${a}${b}`.toUpperCase() || "?";
}

function patientKnmid(id: string): string {
  return `KNM-${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function referentLabel(
  assignedToUserId: string | null,
  currentUserId: string,
): string {
  if (!assignedToUserId) return "Non renseigné";
  if (assignedToUserId === currentUserId) return "Moi — mon portefeuille";
  return "Autre membre du cabinet";
}

export interface PatientProfileHeaderProps {
  patient: PatientDetail;
  currentUserId: string;
  onEditClick: () => void;
  archiveSlot: ReactNode;
}

export function PatientProfileHeaderSkeleton() {
  return (
    <div className="animate-pulse rounded-[28px] border border-gray-200/60 bg-white/40 p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <div className="h-16 w-16 shrink-0 rounded-2xl bg-gray-200" />
          <div className="space-y-2">
            <div className="h-4 w-24 rounded bg-gray-200" />
            <div className="h-8 w-48 rounded bg-gray-200" />
            <div className="h-3 w-64 rounded bg-gray-200" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-lg bg-gray-200" />
          <div className="h-9 w-28 rounded-lg bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

export function PatientProfileHeader({
  patient,
  currentUserId,
  onEditClick,
  archiveSlot,
}: PatientProfileHeaderProps) {
  const ageDisplay =
    patient.dateOfBirth != null && patient.dateOfBirth !== ""
      ? String(computeAge(patient.dateOfBirth))
      : "—";
  const genderDisplay = patient.gender
    ? (GENDER_LABEL[patient.gender] ?? patient.gender)
    : "—";
  const created = new Date(patient.createdAt).toLocaleDateString("fr-FR", {
    dateStyle: "long",
  });

  return (
    <motion.div
      className={cn(
        "rounded-[28px] border border-gray-400/10 bg-white/10 p-6 shadow-[0_1px_6px_rgba(0,0,0,0.04)] backdrop-blur-2xl sm:p-8",
      )}
      variants={slideUp}
      initial="hidden"
      animate="visible"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-lg font-semibold text-white shadow-sm"
            style={{ backgroundColor: "#007AFF" }}
            aria-hidden
          >
            {initials(patient.firstName, patient.lastName)}
          </div>
          <div className="min-w-0">
            <motion.div
              className="flex flex-wrap items-center gap-2"
              variants={fadeIn}
            >
              <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-gray-600">
                {patientKnmid(patient.id)}
              </span>
              {patient.isArchived ? (
                <span className="rounded bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                  Archivé
                </span>
              ) : (
                <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  Actif
                </span>
              )}
            </motion.div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
              {patient.firstName} {patient.lastName}
            </h1>
            {patient.pathology ? (
              <p className="mt-1 text-sm text-gray-600">{patient.pathology}</p>
            ) : (
              <p className="mt-1 text-sm text-gray-500">
                Aucune pathologie renseignée
              </p>
            )}
            <p className="mt-3 text-xs text-gray-500">
              Âge : {ageDisplay} · Genre : {genderDisplay} · Créé le {created}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Kiné référent :{" "}
              {referentLabel(patient.assignedToUserId, currentUserId)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl border-gray-200"
            onClick={onEditClick}
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Modifier
          </Button>
          {archiveSlot}
        </div>
      </div>
    </motion.div>
  );
}
