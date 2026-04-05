"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { TrainingZoneRow } from "@/components/molecules/sessions/TrainingZoneRow";
import { FatigueWarning } from "@/components/molecules/sessions/FatigueWarning";
import { API_URL } from "@/lib/api-url";
import type { CreateSessionPayload } from "@/lib/session-types";
import { calculateOneRMSingle, calculateTrainingZones, roundLoad } from "@kenimi/shared";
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
        setServerError(
          error.message ?? `Erreur ${res.status} — veuillez réessayer.`,
        );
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
      title="Récapitulatif avant sauvegarde"
    >
      <div className="space-y-5">
        {/* Informations principales */}
        <div className="space-y-2 rounded-xl border border-gray-100 bg-gray-50 p-4">
          <Row label="Patient" value={patientName} />
          <Row label="Exercice" value={exerciseName} />
          <Row label="Date" value={payload.sessionDate} />
          <Row label="Mode" value="Test unique" />
          {entry && (
            <>
              <Row label="Charge" value={`${entry.load} kg`} />
              <Row label="Répétitions" value={`${entry.reps}`} />
            </>
          )}
        </div>

        {/* Résultats 1RM */}
        {calc && oneRMRounded !== null && (
          <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              Résultats 1RM
            </p>
            <Row label="1RM exact" value={`${calc.oneRM.toFixed(2)} kg`} />
            <Row
              label="1RM arrondi"
              value={`${oneRMRounded.toFixed(2)} kg`}
              bold
            />
          </div>
        )}

        {/* Zones d'entraînement */}
        {zones.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Zones d&apos;entraînement
            </p>
            {zones.map((zone) => (
              <TrainingZoneRow key={zone.name} zone={zone} />
            ))}
          </div>
        )}

        {/* Avertissement fatigue non masquable */}
        <FatigueWarning />

        {/* Erreur serveur */}
        {serverError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            {serverError}
          </div>
        )}

        {/* Boutons d'action */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSaving}
            className="flex-1 rounded-xl bg-[#007AFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0066CC] disabled:opacity-50"
          >
            {isSaving ? "Sauvegarde…" : "Confirmer et sauvegarder"}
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
      <span className="text-gray-600">{label}</span>
      <span className={cn("text-right text-gray-900", bold && "font-semibold")}>
        {value}
      </span>
    </div>
  );
}
