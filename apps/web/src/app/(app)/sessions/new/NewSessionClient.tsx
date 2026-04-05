"use client";

import { useState, useCallback } from "react";
import { SingleTestForm, type SingleTestFormValues } from "@/components/organisms/sessions/SingleTestForm";
import { ResultsPanel } from "@/components/organisms/sessions/ResultsPanel";
import { SessionPreviewDialog } from "@/components/organisms/sessions/SessionPreviewDialog";
import type { PatientListItem } from "@/lib/patients-types";
import type { ExerciseDto } from "@/lib/exercise-types";
import type { CreateSessionPayload } from "@/lib/session-types";
import { appCardSurface } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

interface NewSessionClientProps {
  patients: PatientListItem[];
  exercises: { globals: ExerciseDto[]; custom: ExerciseDto[] };
  prefillPatientId?: string;
  roundingStep: 0.25 | 0.5 | 1.0 | 2.5;
  defaultRER: number;
}

export function NewSessionClient({
  patients,
  exercises,
  prefillPatientId,
  roundingStep,
  defaultRER,
}: NewSessionClientProps) {
  const [patientId, setPatientId] = useState(prefillPatientId ?? "");
  const [exerciseId, setExerciseId] = useState("");
  const [sessionDate, setSessionDate] = useState<string>(
    new Date().toISOString().split("T")[0] ?? new Date().toISOString().slice(0, 10),
  );
  // mode fixé à 'single' pour cette story (AC#1 — mode multiple désactivé)
  const mode = "single" as const;

  const [liveValues, setLiveValues] = useState<{
    load: number;
    reps: number;
  } | null>(null);
  const [previewPayload, setPreviewPayload] =
    useState<CreateSessionPayload | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const allExercises = [...exercises.globals, ...exercises.custom];

  const handleValuesChange = useCallback(
    (values: { load: number; reps: number } | null) => {
      setLiveValues(values);
    },
    [],
  );

  const handleFormSubmit = (values: SingleTestFormValues) => {
    if (!patientId || !exerciseId) return;
    const payload: CreateSessionPayload = {
      patientId,
      exerciseId,
      mode,
      sessionDate,
      amplitudeConfirmed: values.amplitudeConfirmed,
      tempoConfirmed: values.tempoConfirmed,
      notes: values.notes,
      entries: [{ orderIndex: 1, load: values.load, reps: values.reps }],
    };
    setPreviewPayload(payload);
    setPreviewOpen(true);
  };

  const selectedPatient = patients.find((p) => p.id === patientId);
  const selectedExercise = allExercises.find((e) => e.id === exerciseId);

  return (
    <div className="space-y-6">
      {/* Étape 1 : sélection patient / exercice / date / mode */}
      <div className={cn(appCardSurface, "space-y-4 p-6")}>
        <h2 className="text-base font-semibold text-gray-800">
          Configuration de la session
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Patient */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Patient</label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-xl border border-gray-200/50 bg-white/60 px-3 py-2.5 text-sm text-gray-900 focus:border-[#007AFF]/50 focus:outline-none"
            >
              <option value="">Sélectionner un patient…</option>
              {patients
                .filter((p) => !p.isArchived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                  </option>
                ))}
            </select>
          </div>

          {/* Exercice */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Exercice</label>
            <select
              value={exerciseId}
              onChange={(e) => setExerciseId(e.target.value)}
              className="w-full rounded-xl border border-gray-200/50 bg-white/60 px-3 py-2.5 text-sm text-gray-900 focus:border-[#007AFF]/50 focus:outline-none"
            >
              <option value="">Sélectionner un exercice…</option>
              {exercises.globals.length > 0 && (
                <optgroup label="Exercices globaux">
                  {exercises.globals.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {exercises.custom.length > 0 && (
                <optgroup label="Exercices personnalisés">
                  {exercises.custom.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Date</label>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200/50 bg-white/60 px-3 py-2.5 text-sm text-gray-900 focus:border-[#007AFF]/50 focus:outline-none"
            />
          </div>

          {/* Mode — Tests multiples désactivé (AC#1, AC — story 4.2) */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700">Mode</label>
            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-xl border border-[#007AFF] bg-[#007AFF]/10 px-3 py-2.5 text-sm font-medium text-[#007AFF]"
                aria-pressed="true"
              >
                Test unique
              </button>
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="relative flex-1 cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-400"
              >
                Tests multiples
                <span className="ml-1.5 rounded bg-gray-200 px-1 py-0.5 text-[10px] font-medium text-gray-500">
                  Bientôt
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Étape 2 : formulaire + panneau résultats (côte à côte sur grand écran) */}
      {patientId && exerciseId ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Formulaire saisie */}
          <div className={cn(appCardSurface, "p-6")}>
            <h2 className="mb-5 text-base font-semibold text-gray-800">
              Saisie des données
            </h2>
            <SingleTestForm
              onValuesChange={handleValuesChange}
              onSubmit={handleFormSubmit}
            />
          </div>

          {/* Panneau résultats temps réel (AC#2, #3, #6, #7) */}
          <div>
            <h2 className="mb-3 text-base font-semibold text-gray-800">
              Résultats temps réel
            </h2>
            <ResultsPanel
              load={liveValues?.load ?? null}
              reps={liveValues?.reps ?? null}
              roundingStep={roundingStep}
              defaultRER={defaultRER}
            />
          </div>
        </div>
      ) : (
        <div className={cn(appCardSurface, "flex items-center justify-center p-10 text-center")}>
          <p className="text-sm text-gray-400">
            Sélectionnez un patient et un exercice pour démarrer.
          </p>
        </div>
      )}

      {/* Modale de récapitulatif (AC#9, #10, #11) */}
      {previewPayload && selectedPatient && selectedExercise && (
        <SessionPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          payload={previewPayload}
          patientName={`${selectedPatient.firstName} ${selectedPatient.lastName}`}
          exerciseName={selectedExercise.name}
          roundingStep={roundingStep}
        />
      )}
    </div>
  );
}
