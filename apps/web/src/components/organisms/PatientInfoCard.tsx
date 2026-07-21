"use client";

import { motion } from "framer-motion";
import { Stethoscope } from "lucide-react";
import { fadeIn, slideUp } from "@/lib/animations";
import { appCardSurface } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import type { PatientDetail } from "@/lib/patients-types";

export function PatientInfoCardSkeleton() {
  return (
    <div className={cn("animate-pulse p-5 sm:p-6", appCardSurface)}>
      <div className="h-5 w-40 rounded bg-gray-200" />
      <div className="mt-4 space-y-5">
        <div>
          <div className="h-3 w-24 rounded bg-gray-200" />
          <div className="mt-2 h-4 w-full rounded bg-gray-200" />
        </div>
        <div className="space-y-2 border-t border-gray-100 pt-5">
          <div className="h-3 w-16 rounded bg-gray-200" />
          <div className="h-4 w-full rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

export interface PatientInfoCardProps {
  patient: PatientDetail;
}

export function PatientInfoCard({ patient }: PatientInfoCardProps) {
  return (
    <motion.div
      className={cn(
        "flex h-full min-h-0 flex-col p-5 sm:p-6",
        appCardSurface,
      )}
      variants={slideUp}
      initial="hidden"
      animate="visible"
    >
      <motion.div
        className="flex items-center gap-2 text-sm font-semibold text-gray-900"
        variants={fadeIn}
      >
        <Stethoscope className="h-4 w-4 shrink-0 text-violet-600" aria-hidden />
        Notes médicales
      </motion.div>
      <div className="mt-4 min-h-0 flex-1 space-y-5 text-sm">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Pathologie
          </p>
          {patient.pathology?.trim() ? (
            <p className="mt-2 text-gray-800">{patient.pathology}</p>
          ) : (
            <p className="mt-2 text-gray-500">
              Aucune pathologie renseignée
            </p>
          )}
        </div>
        <div className="border-t border-gray-100 pt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Notes
          </p>
          {patient.notes?.trim() ? (
            <p className="mt-2 whitespace-pre-wrap italic leading-relaxed text-gray-700">
              {patient.notes}
            </p>
          ) : (
            <p className="mt-2 text-gray-500">
              Aucune note pour l&apos;instant.
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
