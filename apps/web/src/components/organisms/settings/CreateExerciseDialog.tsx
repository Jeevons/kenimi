"use client";

import { useState } from "react";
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

interface CreateExerciseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (exercise: ExerciseDto) => void;
}

export function CreateExerciseDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateExerciseDialogProps) {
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

  const handleClose = () => {
    reset();
    setServerError(null);
    onOpenChange(false);
  };

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    setIsLoading(true);
    try {
      const payload: Record<string, unknown> = { name: values.name };
      if (values.description?.trim())
        payload.description = values.description.trim();
      if (values.category) payload.category = values.category;
      if (values.muscleGroups?.trim())
        payload.muscleGroups = values.muscleGroups.trim();

      const res = await fetch(`${API_URL}/api/v1/exercises`, {
        method: "POST",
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
            : "Création impossible.",
        );
        return;
      }

      const created: ExerciseDto = await res.json();
      reset();
      onCreated(created);
      onOpenChange(false);
    } catch {
      setServerError("Une erreur inattendue est survenue.");
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <Modal open={open} onClose={handleClose} title="Ajouter un exercice">
      <form onSubmit={onSubmit} className="space-y-4 px-6 pb-6">
        <FormField
          htmlFor="create-name"
          label="Nom *"
          error={errors.name?.message}
        >
          <input
            id="create-name"
            {...register("name")}
            className={inputBase}
            placeholder="Ex : Squat barre avant"
            autoFocus
          />
        </FormField>

        <FormField
          htmlFor="create-description"
          label="Description"
          error={errors.description?.message}
        >
          <textarea
            id="create-description"
            {...register("description")}
            className={`${inputBase} min-h-[80px] resize-y`}
            placeholder="Description optionnelle…"
          />
        </FormField>

        <FormField
          htmlFor="create-category"
          label="Catégorie"
          error={errors.category?.message}
        >
          <select
            id="create-category"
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
          htmlFor="create-muscleGroups"
          label="Groupes musculaires"
          error={errors.muscleGroups?.message}
        >
          <input
            id="create-muscleGroups"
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
            {isLoading ? "Création…" : "Créer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
