"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { API_URL } from "@/lib/api-url";
import type { PatientDetail } from "@/lib/patients-types";

export interface ArchivePatientButtonProps {
  patient: PatientDetail;
}

export function ArchivePatientButton({ patient }: ArchivePatientButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  async function handleConfirm() {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `${API_URL}/api/v1/patients/${patient.id}/archive`,
        {
          method: "POST",
          credentials: "include",
        },
      );
      if (!res.ok) {
        setError("Archivage impossible. Réessayez.");
        return;
      }
      setOpen(false);
      router.push("/patients");
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      pendingRef.current = false;
      setLoading(false);
    }
  }

  if (patient.isArchived) return null;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="rounded-xl border-orange-200 text-orange-600 hover:bg-orange-50"
        >
          Archiver
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archiver ce patient ?</AlertDialogTitle>
          <AlertDialogDescription>
            {patient.firstName} {patient.lastName} sera retiré de la liste
            active. Ses données et sessions restent accessibles.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={loading}>
            Annuler
          </AlertDialogCancel>
          <Button
            type="button"
            className="bg-orange-600 hover:bg-orange-700"
            disabled={loading}
            onClick={() => void handleConfirm()}
          >
            {loading ? "Archivage…" : "Confirmer l’archivage"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
