"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { API_URL } from "@/lib/api-url";
import type { ExerciseDto } from "@/lib/exercise-types";

interface ArchiveExerciseConfirmProps {
  exercise: ExerciseDto | null;
  onOpenChange: (open: boolean) => void;
  onArchived: (exerciseId: string) => void;
}

export function ArchiveExerciseConfirm({
  exercise,
  onOpenChange,
  onArchived,
}: ArchiveExerciseConfirmProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const handleClose = () => {
    setServerError(null);
    onOpenChange(false);
  };

  const handleConfirm = async () => {
    if (!exercise) return;
    setServerError(null);
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/exercises/${exercise.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setServerError(
          typeof err?.message === "string"
            ? err.message
            : "Archivage impossible.",
        );
        return;
      }

      onArchived(exercise.id);
      onOpenChange(false);
    } catch {
      setServerError("Une erreur inattendue est survenue.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal open={!!exercise} onClose={handleClose} title="Archiver l'exercice">
      <div className="space-y-4 px-6 pb-6">
        <p className="text-sm text-gray-600">
          Êtes-vous sûr(e) de vouloir archiver{" "}
          <span className="font-semibold text-gray-900">{exercise?.name}</span>{" "}
          ?
        </p>
        <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-700">
          Cet exercice ne pourra plus être sélectionné pour une nouvelle
          session. Les sessions existantes restent accessibles.
        </p>

        {serverError && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600"
          >
            {serverError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="rounded-xl bg-red-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-50"
          >
            {isLoading ? "Archivage…" : "Archiver"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
