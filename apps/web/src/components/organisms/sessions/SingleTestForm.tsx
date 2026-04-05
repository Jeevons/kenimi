"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle } from "lucide-react";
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
    .int("Le nombre de répétitions doit être un entier")
    .min(1, "Reps entre 1 et 100")
    .max(100, "Reps entre 1 et 100"),
  notes: z.string().max(2000).optional(),
  amplitudeConfirmed: z
    .boolean()
    .refine((v) => v === true, {
      message: "Vous devez confirmer le maintien de l'amplitude",
    }),
  tempoConfirmed: z
    .boolean()
    .refine((v) => v === true, {
      message: "Vous devez confirmer le maintien du tempo",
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
    defaultValues: {
      amplitudeConfirmed: false,
      tempoConfirmed: false,
    },
  });

  const load = watch("load");
  const reps = watch("reps");

  // Remonter les valeurs valides au panneau résultats (temps réel — AC#2)
  useEffect(() => {
    if (load > 0 && reps >= 1 && reps <= 100 && !isNaN(load) && !isNaN(reps)) {
      onValuesChange({ load, reps });
    } else {
      onValuesChange(null);
    }
  }, [load, reps, onValuesChange]);

  const showRepsWarning = reps > 30;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {/* Charge et répétitions */}
      <div className="grid grid-cols-2 gap-4">
        <FormField htmlFor="load" label="Charge (kg)" error={errors.load?.message}>
          <input
            id="load"
            type="number"
            step="0.25"
            min="0.5"
            max="999.99"
            placeholder="75"
            {...register("load", { valueAsNumber: true })}
            className={cn(inputBase, errors.load && "border-red-300")}
          />
        </FormField>

        <FormField
          htmlFor="reps"
          label="Répétitions"
          error={errors.reps?.message}
        >
          <input
            id="reps"
            type="number"
            min="1"
            max="100"
            placeholder="8"
            {...register("reps", { valueAsNumber: true })}
            className={cn(inputBase, errors.reps && "border-red-300")}
          />
        </FormField>
      </div>

      {/* Avertissement reps > 30 (AC#5) */}
      {showRepsWarning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Au-delà de 30 répétitions, la précision du polynôme Nuzzo 2024 est
            réduite.
          </span>
        </div>
      )}

      {/* Notes */}
      <FormField htmlFor="notes" label="Notes (optionnel)" error={errors.notes?.message}>
        <textarea
          id="notes"
          rows={2}
          maxLength={2000}
          placeholder="Observations, conditions…"
          {...register("notes")}
          className={cn(
            inputBase,
            "resize-none",
            errors.notes && "border-red-300",
          )}
        />
      </FormField>

      {/* Prérequis obligatoires (AC#8) */}
      <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Conditions à confirmer avant sauvegarde
        </p>

        {/* Amplitude confirmée */}
        <label className="group flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            {...register("amplitudeConfirmed")}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#007AFF]"
          />
          <div className="space-y-0.5">
            <span className="text-sm font-medium text-gray-800">
              Amplitude conservée
            </span>
            <p className="text-xs text-gray-500">
              L&apos;exécution respecte l&apos;amplitude complète du mouvement.
            </p>
          </div>
        </label>
        {errors.amplitudeConfirmed && (
          <p className="text-xs text-red-500">
            {errors.amplitudeConfirmed.message}
          </p>
        )}

        {/* Tempo confirmé */}
        <label className="group flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            {...register("tempoConfirmed")}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#007AFF]"
          />
          <div className="space-y-0.5">
            <span className="text-sm font-medium text-gray-800">
              Tempo conservé
            </span>
            <p className="text-xs text-gray-500">
              La cadence d&apos;exécution est maîtrisée et régulière.
            </p>
          </div>
        </label>
        {errors.tempoConfirmed && (
          <p className="text-xs text-red-500">
            {errors.tempoConfirmed.message}
          </p>
        )}

        {/* Message global si les deux prérequis ne sont pas cochés */}
        {(errors.amplitudeConfirmed || errors.tempoConfirmed) && (
          <p className="text-xs font-medium text-red-600">
            Les deux conditions doivent être confirmées avant de sauvegarder.
          </p>
        )}
      </div>

      {/* Bouton continuer */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-[#007AFF] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0066CC] disabled:opacity-50"
      >
        {isSubmitting ? "Chargement…" : "Continuer vers le récapitulatif"}
      </button>
    </form>
  );
}
