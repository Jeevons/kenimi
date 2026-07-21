"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, Info } from "lucide-react";
import { FormField } from "@/components/molecules/forms/FormField";
import { inputBase } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

const singleTestSchema = z.object({
  load: z
    .number()
    .min(0.5, "Charge entre 0.5 et 999.99 kg")
    .max(999.99, "Charge entre 0.5 et 999.99 kg"),
  reps: z
    .number()
    .int("Doit être un entier")
    .min(1, "Reps entre 1 et 100")
    .max(100, "Reps entre 1 et 100"),
  notes: z.string().max(2000).optional(),
  amplitudeConfirmed: z
    .boolean()
    .refine((v) => v === true, {
      message: "Confirmation requise",
    }),
  tempoConfirmed: z
    .boolean()
    .refine((v) => v === true, {
      message: "Confirmation requise",
    }),
});

export type SingleTestFormValues = z.infer<typeof singleTestSchema>;

interface SingleTestFormProps {
  onValuesChange: (values: { load: number; reps: number } | null) => void;
  onSubmit: (values: SingleTestFormValues) => void;
  isSubmitting?: boolean;
}

export function SingleTestForm({
  onValuesChange,
  onSubmit,
  isSubmitting = false,
}: SingleTestFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SingleTestFormValues>({
    resolver: zodResolver(singleTestSchema),
    defaultValues: { amplitudeConfirmed: false, tempoConfirmed: false },
  });

  const load = watch("load");
  const reps = watch("reps");

  useEffect(() => {
    if (load > 0 && reps >= 1 && reps <= 100 && !isNaN(load) && !isNaN(reps)) {
      onValuesChange({ load, reps });
    } else {
      onValuesChange(null);
    }
  }, [load, reps, onValuesChange]);

  const showRepsWarning = reps > 30;
  const hasCheckboxError = !!(errors.amplitudeConfirmed || errors.tempoConfirmed);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {/* Charge + Reps */}
      <div className="grid grid-cols-2 gap-3">
        <FormField htmlFor="load" label="Charge (kg)" error={errors.load?.message}>
          <input
            id="load"
            type="number"
            step="0.25"
            min="0.5"
            max="999.99"
            placeholder="75"
            {...register("load", { valueAsNumber: true })}
            className={cn(inputBase, errors.load && "border-red-300 focus:border-red-400")}
          />
        </FormField>

        <FormField htmlFor="reps" label="Répétitions" error={errors.reps?.message}>
          <input
            id="reps"
            type="number"
            min="1"
            max="100"
            placeholder="8"
            {...register("reps", { valueAsNumber: true })}
            className={cn(inputBase, errors.reps && "border-red-300 focus:border-red-400")}
          />
        </FormField>
      </div>

      {/* Avertissement reps > 30 (AC#5) */}
      {showRepsWarning && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Au-delà de 30 répétitions, la précision du polynôme Nuzzo 2024 est réduite.
          </span>
        </div>
      )}

      {/* Notes */}
      <FormField htmlFor="notes" label="Notes (optionnel)" error={errors.notes?.message}>
        <textarea
          id="notes"
          rows={2}
          maxLength={2000}
          placeholder="Observations, conditions particulières…"
          {...register("notes")}
          className={cn(inputBase, "resize-none")}
        />
      </FormField>

      {/* Prérequis obligatoires (AC#8) */}
      <div
        className={cn(
          "space-y-3 rounded-2xl border p-4 transition-colors",
          hasCheckboxError ? "border-red-200 bg-red-50" : "border-gray-100 bg-gray-50",
        )}
      >
        <div className="flex items-center gap-2">
          <Info className={cn("h-3.5 w-3.5 shrink-0", hasCheckboxError ? "text-red-400" : "text-gray-400")} />
          <p className={cn("text-xs font-semibold", hasCheckboxError ? "text-red-600" : "text-gray-500")}>
            Conditions à confirmer avant de continuer
          </p>
        </div>

        <div className="flex items-start gap-3">
          <input
            id="amplitudeConfirmed"
            type="checkbox"
            {...register("amplitudeConfirmed")}
            className="mt-0.5 h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#007AFF]"
          />
          <div className="flex items-center gap-1.5">
            <label htmlFor="amplitudeConfirmed" className="cursor-pointer text-sm font-medium text-gray-800">
              Amplitude conservée
            </label>
            <InfoTooltip text="L'exécution respecte l'amplitude complète du mouvement." />
          </div>
        </div>

        <div className="flex items-start gap-3">
          <input
            id="tempoConfirmed"
            type="checkbox"
            {...register("tempoConfirmed")}
            className="mt-0.5 h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#007AFF]"
          />
          <div className="flex items-center gap-1.5">
            <label htmlFor="tempoConfirmed" className="cursor-pointer text-sm font-medium text-gray-800">
              Tempo conservé
            </label>
            <InfoTooltip text="La cadence d'exécution est maîtrisée et régulière." />
          </div>
        </div>

        {hasCheckboxError && (
          <p className="text-xs font-medium text-red-600">
            Les deux conditions doivent être confirmées avant de sauvegarder.
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-[#007AFF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0066CC] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Chargement…" : "Voir le récapitulatif →"}
      </button>
    </form>
  );
}

function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <Info className="h-3.5 w-3.5 cursor-default text-gray-400 group-hover:text-gray-600" />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-48 -translate-x-1/2 rounded-lg bg-gray-800 px-2.5 py-1.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}
