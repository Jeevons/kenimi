"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Stethoscope, User, UserCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  bodyFromForm,
  createPatientSchema,
  GENDER_OPTIONS,
  type CreatePatientForm,
} from "@/app/(app)/patients/AddPatientDialog";
import { DatePicker } from "@/components/atoms/DatePicker";
import { Select, type SelectOption } from "@/components/atoms/Select";
import { FormField } from "@/components/molecules/forms/FormField";
import { Modal } from "@/components/ui/Modal";
import { Surface } from "@/components/ui/Surface";
import { API_URL } from "@/lib/api-url";
import type { PatientDetail } from "@/lib/patients-types";
import { inputBase } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

function patientToFormValues(patient: PatientDetail): CreatePatientForm {
  return {
    firstName: patient.firstName,
    lastName: patient.lastName,
    dateOfBirth: patient.dateOfBirth ?? "",
    gender: patient.gender ?? "",
    email: patient.email ?? "",
    phone: patient.phone ?? "",
    pathology: patient.pathology ?? "",
    notes: patient.notes ?? "",
    assignedToUserId: patient.assignedToUserId ?? "",
  };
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

export interface EditPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientDetail;
  currentUserId: string;
}

export function EditPatientDialog({
  open,
  onOpenChange,
  patient,
  currentUserId,
}: EditPatientDialogProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<CreatePatientForm>({
    resolver: zodResolver(createPatientSchema),
    defaultValues: patientToFormValues(patient),
  });

  useEffect(() => {
    if (!open) {
      setServerError(null);
      return;
    }
    form.reset(patientToFormValues(patient));
    setServerError(null);
  }, [open, patient, form]);

  const handleClose = () => {
    setServerError(null);
    onOpenChange(false);
  };

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const res = await fetch(
        `${API_URL}/api/v1/patients/${patient.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(bodyFromForm(values)),
        },
      );
      if (res.status === 409) {
        setServerError(
          "Cet email est déjà utilisé par un autre patient.",
        );
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setServerError(
          typeof err?.message === "string"
            ? err.message
            : "Enregistrement impossible.",
        );
        return;
      }
      onOpenChange(false);
      router.refresh();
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
      title="Modifier le patient"
      className="md:max-w-2xl"
    >
      <div className="px-4 pb-4 pt-1 sm:px-6 sm:pb-6">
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
                  htmlFor="ep-firstName"
                  label="Prénom *"
                  error={errors.firstName?.message}
                >
                  <input
                    id="ep-firstName"
                    {...form.register("firstName")}
                    className={inputBase}
                    maxLength={100}
                    autoComplete="given-name"
                  />
                </FormField>
                <FormField
                  htmlFor="ep-lastName"
                  label="Nom *"
                  error={errors.lastName?.message}
                >
                  <input
                    id="ep-lastName"
                    {...form.register("lastName")}
                    className={inputBase}
                    maxLength={100}
                    autoComplete="family-name"
                  />
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)]">
                <FormField htmlFor="ep-dob" label="Date de naissance">
                  <Controller
                    name="dateOfBirth"
                    control={form.control}
                    render={({ field }) => (
                      <DatePicker
                        id="ep-dob"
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
                <FormField htmlFor="ep-gender" label="Genre">
                  <Controller
                    name="gender"
                    control={form.control}
                    render={({ field }) => (
                      <Select
                        id="ep-gender"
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
                htmlFor="ep-email"
                label="E-mail"
                error={errors.email?.message}
              >
                <input
                  id="ep-email"
                  type="email"
                  {...form.register("email")}
                  className={inputBase}
                  autoComplete="email"
                  placeholder="exemple@email.com"
                />
              </FormField>
              <FormField htmlFor="ep-phone" label="Téléphone">
                <input
                  id="ep-phone"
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
              <FormField htmlFor="ep-pathology" label="Pathologie">
                <textarea
                  id="ep-pathology"
                  {...form.register("pathology")}
                  rows={2}
                  className={cn(inputBase, "min-h-[4.5rem] resize-y")}
                  placeholder="Motif principal, diagnostic fonctionnel…"
                />
              </FormField>
              <FormField htmlFor="ep-notes" label="Notes internes">
                <textarea
                  id="ep-notes"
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
            <FormField htmlFor="ep-assign" label="Kiné référent">
              <Controller
                name="assignedToUserId"
                control={form.control}
                render={({ field }) => (
                  <Select
                    id="ep-assign"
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
              {isSubmitting ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
