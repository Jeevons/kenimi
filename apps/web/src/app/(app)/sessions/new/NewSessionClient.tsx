"use client";

import { useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { Dumbbell, CalendarDays, User } from "lucide-react";
import { Select, type SelectOption } from "@/components/atoms/Select";
import { DatePicker } from "@/components/atoms/DatePicker";
import { Surface } from "@/components/ui/Surface";
import { FormField } from "@/components/molecules/forms/FormField";
import { SingleTestForm, type SingleTestFormValues } from "@/components/organisms/sessions/SingleTestForm";
import { ResultsPanel } from "@/components/organisms/sessions/ResultsPanel";
import { SessionPreviewDialog } from "@/components/organisms/sessions/SessionPreviewDialog";
import { fadeIn, slideUp } from "@/lib/animations";
import type { PatientListItem } from "@/lib/patients-types";
import type { ExerciseDto } from "@/lib/exercise-types";
import type { CreateSessionPayload } from "@/lib/session-types";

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
    new Date().toISOString().slice(0, 10),
  );
  const [liveValues, setLiveValues] = useState<{ load: number; reps: number } | null>(null);
  const [previewPayload, setPreviewPayload] = useState<CreateSessionPayload | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Options pour les sélecteurs
  const patientOptions = useMemo<SelectOption<string>[]>(() => [
    { value: "", label: "Sélectionner un patient…", disabled: true },
    ...patients
      .filter((p) => !p.isArchived)
      .map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` })),
  ], [patients]);

  const exerciseOptions = useMemo<SelectOption<string>[]>(() => {
    const opts: SelectOption<string>[] = [
      { value: "", label: "Sélectionner un exercice…", disabled: true },
    ];
    exercises.globals.forEach((e) => opts.push({ value: e.id, label: e.name }));
    exercises.custom.forEach((e) => opts.push({ value: e.id, label: `${e.name} ✦` }));
    return opts;
  }, [exercises]);

  const selectedPatient = patients.find((p) => p.id === patientId);
  const selectedExercise = [
    ...exercises.globals,
    ...exercises.custom,
  ].find((e) => e.id === exerciseId);

  const isPatientFixed = Boolean(prefillPatientId);
  const canShowForm = Boolean(patientId && exerciseId);

  const handleValuesChange = useCallback(
    (values: { load: number; reps: number } | null) => setLiveValues(values),
    [],
  );

  const handleFormSubmit = (values: SingleTestFormValues) => {
    if (!patientId || !exerciseId) return;
    setPreviewPayload({
      patientId,
      exerciseId,
      mode: "single",
      sessionDate,
      amplitudeConfirmed: values.amplitudeConfirmed,
      tempoConfirmed: values.tempoConfirmed,
      notes: values.notes,
      entries: [{ orderIndex: 1, load: values.load, reps: values.reps }],
    });
    setPreviewOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* ── Configuration de la session ── */}
      <motion.div variants={slideUp} initial="hidden" animate="visible">
        <Surface className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50">
              <CalendarDays className="h-4 w-4 text-blue-600" />
            </div>
            <h2 className="text-base font-bold text-gray-900">Configuration</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Patient — chip fixé si venu de la fiche patient, dropdown sinon */}
            {isPatientFixed ? (
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-gray-400" />
                  Patient
                </p>
                <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5">
                  <span className="text-sm font-medium text-blue-900">
                    {selectedPatient
                      ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
                      : patientId}
                  </span>
                </div>
              </div>
            ) : (
              <FormField htmlFor="patient-select" label="Patient">
                <Select<string>
                  id="patient-select"
                  value={patientId}
                  onChange={setPatientId}
                  options={patientOptions}
                  triggerWidth="full"
                />
              </FormField>
            )}

            {/* Exercice */}
            <FormField htmlFor="exercise-select" label="Exercice">
              <Select<string>
                id="exercise-select"
                value={exerciseId}
                onChange={setExerciseId}
                options={exerciseOptions}
                triggerWidth="full"
              />
            </FormField>

            {/* Date */}
            <FormField htmlFor="session-date" label="Date">
              <DatePicker
                id="session-date"
                value={sessionDate}
                onChange={setSessionDate}
                toDate={new Date()}
                allowClear={false}
              />
            </FormField>
          </div>

          {/* Mode — désactivé pour cette story */}
          <div className="mt-4 space-y-1.5">
            <p className="text-sm font-medium text-gray-700">Mode de test</p>
            <div className="inline-flex gap-2">
              <button
                type="button"
                aria-pressed="true"
                className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700"
              >
                Test unique
              </button>
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-sm text-gray-400"
              >
                Tests multiples
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Bientôt
                </span>
              </button>
            </div>
          </div>
        </Surface>
      </motion.div>

      {/* ── Saisie + Résultats ── */}
      {canShowForm ? (
        <motion.div
          variants={fadeIn}
          initial="hidden"
          animate="visible"
          className="grid gap-5 lg:grid-cols-2"
        >
          {/* Formulaire de saisie */}
          <Surface className="p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50">
                <Dumbbell className="h-4 w-4 text-violet-600" />
              </div>
              <h2 className="text-base font-bold text-gray-900">Saisie des données</h2>
            </div>
            <SingleTestForm
              onValuesChange={handleValuesChange}
              onSubmit={handleFormSubmit}
            />
          </Surface>

          {/* Panneau résultats temps réel */}
          <div>
            <ResultsPanel
              load={liveValues?.load ?? null}
              reps={liveValues?.reps ?? null}
              roundingStep={roundingStep}
              defaultRER={defaultRER}
            />
          </div>
        </motion.div>
      ) : (
        <Surface className="flex items-center justify-center p-10 text-center" variant="subtle">
          <p className="text-sm text-gray-400">
            Sélectionnez un patient et un exercice pour saisir les données.
          </p>
        </Surface>
      )}

      {/* Modale récapitulatif */}
      {previewPayload && selectedExercise && (
        <SessionPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          payload={previewPayload}
          patientName={
            selectedPatient
              ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
              : "—"
          }
          exerciseName={selectedExercise.name}
          roundingStep={roundingStep}
        />
      )}
    </div>
  );
}
