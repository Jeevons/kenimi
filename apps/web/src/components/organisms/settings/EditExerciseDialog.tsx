"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "@/components/ui/Modal";
import { FormField } from "@/components/molecules/forms/FormField";
import { inputBase } from "@/lib/design-tokens";
import { API_URL } from "@/lib/api-url";
import type { ExerciseDto, ExerciseCategory } from "@/lib/exercise-types";
import { EXERCISE_CATEGORY_LABELS } from "@/lib/exercise-types";

const exerciseFormSchema = z.object({
  name: z
    .string()
    .min(1, "Le nom est obligatoire")
    .max(255, "Le nom ne peut pas dépasser 255 caractères"),
  description: z.string().max(2000).optional(),
  category: z
    .enum(["lower_body", "upper_body", "core", "full_body", "other"])
    .optional(),
  muscleGroups: z.string().max(500).optional(),
});

type ExerciseFormValues = z.infer<typeof exerciseFormSchema>;

interface EditExerciseDialogProps {
  exercise: ExerciseDto | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: (exercise: ExerciseDto) => void;
}

export function EditExerciseDialog({
  exercise,
  onOpenChange,
  onUpdated,
}: EditExerciseDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema),
  });

  useEffect(() => {
    if (exercise) {
      reset({
        name: exercise.name,
        description: exercise.description ?? "",
        category:
          (exercise.category as ExerciseCategory | undefined) ?? undefined,
        muscleGroups: exercise.muscleGroups ?? "",
      });
      setServerError(null);
    }
  }, [exercise, reset]);

  const handleClose = () => {
    setServerError(null);
    onOpenChange(false);
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!exercise) return;
    setServerError(null);
    setIsLoading(true);
    try {
      const payload: Record<string, unknown> = { name: values.name };
      if (values.description !== undefined)
        payload.description = values.description?.trim() || null;
      if (values.category) payload.category = values.category;
      if (values.muscleGroups !== undefined)
        payload.muscleGroups = values.muscleGroups?.trim() || null;

      const res = await fetch(`${API_URL}/api/v1/exercises/${exercise.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.status === 409) {
        setServerError(
          "Un exercice avec ce nom existe déjà dans votre cabinet.",
        );
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setServerError(
          typeof err?.message === "string"
            ? err.message
            : "Modification impossible.",
        );
        return;
      }

      const updated: ExerciseDto = await res.json();
      onUpdated(updated);
      onOpenChange(false);
    } catch {
      setServerError("Une erreur inattendue est survenue.");
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <Modal open={!!exercise} onClose={handleClose} title="Modifier l'exercice">
      <form onSubmit={onSubmit} className="space-y-4 px-6 pb-6">
        <FormField
          htmlFor="edit-name"
          label="Nom *"
          error={errors.name?.message}
        >
          <input
            id="edit-name"
            {...register("name")}
            className={inputBase}
            placeholder="Ex : Squat barre avant"
          />
        </FormField>

        <FormField
          htmlFor="edit-description"
          label="Description"
          error={errors.description?.message}
        >
          <textarea
            id="edit-description"
            {...register("description")}
            className={`${inputBase} min-h-[80px] resize-y`}
            placeholder="Description optionnelle…"
          />
        </FormField>

        <FormField
          htmlFor="edit-category"
          label="Catégorie"
          error={errors.category?.message}
        >
          <select
            id="edit-category"
            {...register("category")}
            className={inputBase}
          >
            <option value="">— Choisir une catégorie —</option>
            {(
              Object.entries(EXERCISE_CATEGORY_LABELS) as [
                ExerciseCategory,
                string,
              ][]
            ).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          htmlFor="edit-muscleGroups"
          label="Groupes musculaires"
          error={errors.muscleGroups?.message}
        >
          <input
            id="edit-muscleGroups"
            {...register("muscleGroups")}
            className={inputBase}
            placeholder="Ex : Quadriceps, ischio-jambiers"
          />
        </FormField>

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
            type="submit"
            disabled={isLoading}
            className="rounded-xl bg-[#007AFF] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0062cc] disabled:opacity-50"
          >
            {isLoading ? "Modification…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
