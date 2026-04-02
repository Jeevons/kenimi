"use client";

import { motion } from "framer-motion";
import { Mail, Phone, StickyNote } from "lucide-react";
import { fadeIn, slideUp } from "@/lib/animations";
import { glassFormPanel } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import type { PatientDetail } from "@/lib/patients-types";

export function PatientInfoCardSkeleton() {
  return (
    <div
      className={cn(
        "animate-pulse rounded-2xl border border-gray-200/60 p-5",
        glassFormPanel,
      )}
    >
      <div className="h-5 w-32 rounded bg-gray-200" />
      <div className="mt-4 space-y-3">
        <div className="h-4 w-full rounded bg-gray-200" />
        <div className="h-4 w-3/4 rounded bg-gray-200" />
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
      className={cn("rounded-2xl p-5 sm:p-6", glassFormPanel)}
      variants={slideUp}
      initial="hidden"
      animate="visible"
    >
      <motion.h2
        className="text-sm font-semibold text-gray-900"
        variants={fadeIn}
      >
        Contact &amp; notes
      </motion.h2>
      <ul className="mt-4 space-y-4 text-sm">
        <li className="flex gap-3">
          <Mail
            className="mt-0.5 h-4 w-4 shrink-0 text-gray-400"
            aria-hidden
          />
          <div>
            <p className="text-xs font-medium text-gray-500">E-mail</p>
            <p className="text-gray-800">
              {patient.email?.trim() ? patient.email : "—"}
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <Phone
            className="mt-0.5 h-4 w-4 shrink-0 text-gray-400"
            aria-hidden
          />
          <div>
            <p className="text-xs font-medium text-gray-500">Téléphone</p>
            <p className="text-gray-800">
              {patient.phone?.trim() ? patient.phone : "—"}
            </p>
          </div>
        </li>
        <li className="flex gap-3">
          <StickyNote
            className="mt-0.5 h-4 w-4 shrink-0 text-gray-400"
            aria-hidden
          />
          <div>
            <p className="text-xs font-medium text-gray-500">
              Notes cliniques
            </p>
            {patient.notes?.trim() ? (
              <p className="italic leading-relaxed text-gray-700">
                {patient.notes}
              </p>
            ) : (
              <p className="text-gray-500">
                Aucune note clinique pour l&apos;instant
              </p>
            )}
          </div>
        </li>
      </ul>
    </motion.div>
  );
}
