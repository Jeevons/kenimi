"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Stethoscope, User, UserCircle } from "lucide-react";
import { DatePicker } from "@/components/atoms/DatePicker";
import { Select, type SelectOption } from "@/components/atoms/Select";
import { FormField } from "@/components/molecules/forms/FormField";
import { Modal } from "@/components/ui/Modal";
import { Surface } from "@/components/ui/Surface";
import { API_URL } from "@/lib/api-url";
import { inputBase } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

export const genderValues = [
  "male",
  "female",
  "other",
  "not_specified",
] as const;

export const createPatientSchema = z.object({
  firstName: z.string().min(1, "Prénom requis").max(100),
  lastName: z.string().min(1, "Nom requis").max(100),
  dateOfBirth: z.string().optional(),
  gender: z.union([z.literal(""), z.enum(genderValues)]),
  email: z.union([z.literal(""), z.email("Email invalide")]),
  phone: z.string().max(30).optional().or(z.literal("")),
  pathology: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  assignedToUserId: z.union([z.literal(""), z.uuid()]),
});

export type CreatePatientForm = z.infer<typeof createPatientSchema>;

export const GENDER_OPTIONS: SelectOption<string>[] = [
  { value: "", label: "Non renseigné" },
  { value: "male", label: "Homme" },
  { value: "female", label: "Femme" },
  { value: "other", label: "Autre" },
  { value: "not_specified", label: "Préfère ne pas préciser" },
];

export interface AddPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string;
  onCreated: (patientId: string) => void;
}

export function bodyFromForm(
  values: CreatePatientForm,
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
  };
  if (values.dateOfBirth?.trim()) body.dateOfBirth = values.dateOfBirth.trim();
  if (values.gender) body.gender = values.gender;
  if (values.assignedToUserId && values.assignedToUserId !== "") {
    body.assignedToUserId = values.assignedToUserId;
  }
  // Nullable fields: null = effacer la valeur existante
  body.email = values.email?.trim() ? values.email.trim().toLowerCase() : null;
  body.phone = values.phone?.trim() ? values.phone.trim() : null;
  body.pathology = values.pathology?.trim() ? values.pathology.trim() : null;
  body.notes = values.notes?.trim() ? values.notes.trim() : null;
  return body;
}

function SectionHeader({
  icon,
  iconClassName,
  title,
  description,
}: {
  icon: ReactNode;
  iconClassName: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          iconClassName,
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 pt-0.5">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="mt-0.5 text-xs leading-snug text-gray-500">
          {description}
        </p>
      </div>
    </div>
  );
}

export function AddPatientDialog({
  open,
  onOpenChange,
  currentUserId,
  onCreated,
}: AddPatientDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreatePatientForm>({
    resolver: zodResolver(createPatientSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "",
      email: "",
      phone: "",
      pathology: "",
      notes: "",
      assignedToUserId: "",
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset();
      setServerError(null);
      return;
    }
    setServerError(null);
  }, [open, form]);

  const handleClose = () => {
    setServerError(null);
    onOpenChange(false);
  };

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/patients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(bodyFromForm(values)),
      });
      if (res.status === 409) {
        setServerError(
          "Un patient avec cet e-mail existe déjà pour ce cabinet.",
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
      const data: unknown = await res.json();
      const id =
        data && typeof data === "object" && "id" in data
          ? String((data as { id: unknown }).id)
          : "";
      if (!id) {
        setServerError("Réponse API inattendue.");
        return;
      }
      form.reset();
      onOpenChange(false);
      onCreated(id);
    } catch {
      setServerError("Erreur réseau. Réessayez.");
    }
  });

  const { errors, isSubmitting } = form.formState;

  const referentOptions = useMemo<SelectOption<string>[]>(
    () => [
      { value: "", label: "Aucun pour l’instant" },
      { value: currentUserId, label: "Moi — mon portefeuille" },
    ],
    [currentUserId],
  );

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Ajouter un patient"
      className="md:max-w-2xl"
    >
      <div className="px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
        <p className="mb-5 text-sm leading-relaxed text-gray-500">
          Les champs marqués d’une astérisque sont obligatoires. Le reste peut
          être complété plus tard depuis la fiche patient.
        </p>

        {serverError && (
          <div
            className="mb-5 rounded-xl border border-red-100 bg-red-50/90 px-3 py-2.5 text-sm text-red-600 backdrop-blur-sm"
            role="alert"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <Surface variant="subtle" className="p-4 sm:p-5">
            <SectionHeader
              icon={<User className="h-4 w-4 text-blue-600" aria-hidden />}
              iconClassName="bg-blue-50"
              title="Identité"
              description="Nom affiché dans la liste et sur la fiche."
            />
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  htmlFor="ap-firstName"
                  label="Prénom *"
                  error={errors.firstName?.message}
                >
                  <input
                    id="ap-firstName"
                    {...form.register("firstName")}
                    className={inputBase}
                    maxLength={100}
                    autoComplete="given-name"
                  />
                </FormField>
                <FormField
                  htmlFor="ap-lastName"
                  label="Nom *"
                  error={errors.lastName?.message}
                >
                  <input
                    id="ap-lastName"
                    {...form.register("lastName")}
                    className={inputBase}
                    maxLength={100}
                    autoComplete="family-name"
                  />
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
                <FormField htmlFor="ap-dob" label="Date de naissance">
                  <Controller
                    name="dateOfBirth"
                    control={form.control}
                    render={({ field }) => (
                      <DatePicker
                        id="ap-dob"
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        disabled={isSubmitting}
                        placeholder="Non renseigné"
                        fromDate={new Date(1900, 0, 1)}
                        toDate={new Date()}
                      />
                    )}
                  />
                </FormField>
                <FormField htmlFor="ap-gender" label="Genre">
                  <Controller
                    name="gender"
                    control={form.control}
                    render={({ field }) => (
                      <Select
                        id="ap-gender"
                        value={field.value}
                        onChange={field.onChange}
                        options={GENDER_OPTIONS}
                        disabled={isSubmitting}
                      />
                    )}
                  />
                </FormField>
              </div>
            </div>
          </Surface>

          <Surface variant="subtle" className="p-4 sm:p-5">
            <SectionHeader
              icon={<Mail className="h-4 w-4 text-violet-600" aria-hidden />}
              iconClassName="bg-violet-50"
              title="Coordonnées"
              description="Optionnel — utile pour le suivi ou le portail patient (futures évolutions)."
            />
            <div className="space-y-3">
              <FormField
                htmlFor="ap-email"
                label="E-mail"
                error={errors.email?.message}
              >
                <input
                  id="ap-email"
                  type="email"
                  {...form.register("email")}
                  className={inputBase}
                  autoComplete="email"
                  placeholder="exemple@email.com"
                />
              </FormField>
              <FormField htmlFor="ap-phone" label="Téléphone">
                <input
                  id="ap-phone"
                  type="tel"
                  {...form.register("phone")}
                  className={inputBase}
                  maxLength={30}
                  autoComplete="tel"
                  placeholder="06 …"
                />
              </FormField>
            </div>
          </Surface>

          <Surface variant="subtle" className="p-4 sm:p-5">
            <SectionHeader
              icon={
                <Stethoscope className="h-4 w-4 text-emerald-600" aria-hidden />
              }
              iconClassName="bg-emerald-50"
              title="Dossier clinique"
              description="Aperçu dans la liste des patients (pathologie tronquée)."
            />
            <div className="space-y-3">
              <FormField htmlFor="ap-pathology" label="Pathologie">
                <textarea
                  id="ap-pathology"
                  {...form.register("pathology")}
                  rows={2}
                  className={cn(inputBase, "min-h-[4.5rem] resize-y")}
                  placeholder="Motif principal, diagnostic fonctionnel…"
                />
              </FormField>
              <FormField htmlFor="ap-notes" label="Notes internes">
                <textarea
                  id="ap-notes"
                  {...form.register("notes")}
                  rows={2}
                  className={cn(inputBase, "min-h-[4.5rem] resize-y")}
                  placeholder="Visibles uniquement dans le cabinet."
                />
              </FormField>
            </div>
          </Surface>

          <Surface variant="subtle" className="p-4 sm:p-5">
            <SectionHeader
              icon={
                <UserCircle className="h-4 w-4 text-amber-600" aria-hidden />
              }
              iconClassName="bg-amber-50"
              title="Référent"
              description="Attribuer le patient à un kiné du cabinet (portefeuille)."
            />
            <FormField htmlFor="ap-assign" label="Kiné référent">
              <Controller
                name="assignedToUserId"
                control={form.control}
                render={({ field }) => (
                  <Select
                    id="ap-assign"
                    value={field.value}
                    onChange={field.onChange}
                    options={referentOptions}
                    disabled={isSubmitting}
                  />
                )}
              />
            </FormField>
          </Surface>

          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#007AFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0066CC] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Création en cours…" : "Créer le patient"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
