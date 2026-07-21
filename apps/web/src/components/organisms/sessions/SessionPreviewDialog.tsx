"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { TrainingZoneRow } from "@/components/molecules/sessions/TrainingZoneRow";
import { FatigueWarning } from "@/components/molecules/sessions/FatigueWarning";
import { API_URL } from "@/lib/api-url";
import type { CreateSessionPayload } from "@/lib/session-types";
import { calculateOneRMSingle, calculateTrainingZones, roundLoad } from "@kenimi/shared/calculations";
import { cn } from "@/lib/utils";

interface SessionPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payload: CreateSessionPayload;
  patientName: string;
  exerciseName: string;
  roundingStep: 0.25 | 0.5 | 1.0 | 2.5;
}

export function SessionPreviewDialog({
  open,
  onOpenChange,
  payload,
  patientName,
  exerciseName,
  roundingStep,
}: SessionPreviewDialogProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const entry = payload.entries[0];
  const calc = entry ? calculateOneRMSingle(entry.load, entry.reps) : null;
  const oneRMRounded = calc ? roundLoad(calc.oneRM, roundingStep) : null;
  const zones = calc ? calculateTrainingZones(calc.oneRM) : [];

  const formattedDate = new Date(payload.sessionDate).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const handleConfirm = async () => {
    setServerError(null);
    setIsSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "Erreur inconnue" }));
        setServerError(error.message ?? `Erreur ${res.status} — veuillez réessayer.`);
        return;
      }

      const { session } = await res.json();
      router.push(`/sessions/${session.id}`);
    } catch {
      setServerError("Une erreur réseau s'est produite. Veuillez réessayer.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !isSaving && onOpenChange(false)}
      title="Récapitulatif"
    >
      <div className="px-4 sm:px-6 pb-6 pt-2 space-y-4">

        {/* Infos session */}
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            Session
          </p>
          <Row label="Patient" value={patientName} />
          <Row label="Exercice" value={exerciseName} />
          <Row label="Date" value={formattedDate} />
          {entry && (
            <>
              <div className="my-1 border-t border-gray-200" />
              <Row label="Charge" value={`${entry.load} kg`} />
              <Row label="Répétitions" value={`${entry.reps}`} />
            </>
          )}
        </div>

        {/* Résultats 1RM */}
        {calc && oneRMRounded !== null && (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-500">
              Estimation 1RM
            </p>
            <Row label="% 1RM utilisé" value={`${calc.percentOneRM.toFixed(1)} %`} />
            <Row label="1RM exact" value={`${calc.oneRM.toFixed(2)} kg`} />
            <Row label="1RM arrondi" value={`${oneRMRounded.toFixed(2)} kg`} bold />
          </div>
        )}

        {/* Zones d'entraînement */}
        {zones.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 px-0.5">
              Zones d&apos;entraînement
            </p>
            <div className="space-y-2">
              {zones.map((zone) => (
                <TrainingZoneRow key={zone.name} zone={zone} />
              ))}
            </div>
          </div>
        )}

        {/* Avertissement fatigue */}
        <FatigueWarning />

        {/* Erreur serveur */}
        {serverError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Modifier
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSaving}
            className="flex-1 rounded-xl bg-[#007AFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0066CC] disabled:opacity-50"
          >
            {isSaving ? "Sauvegarde…" : "Confirmer →"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Row({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={cn("text-right font-medium text-gray-900", bold && "font-semibold text-blue-700")}>
        {value}
      </span>
    </div>
  );
}
