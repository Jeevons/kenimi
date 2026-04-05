import { TrainingZoneRow } from "@/components/molecules/sessions/TrainingZoneRow";
import { FatigueWarning } from "@/components/molecules/sessions/FatigueWarning";
import type { SessionDetailDto } from "@/lib/session-types";
import { appCardSurface } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

interface SessionDetailViewProps {
  data: SessionDetailDto;
}

export function SessionDetailView({ data }: SessionDetailViewProps) {
  const { session, entries, result, zones, patient, exercise } = data;

  const entry = entries[0];
  const formattedDate = new Date(session.sessionDate).toLocaleDateString(
    "fr-FR",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );
  const formattedCalculatedAt = result
    ? new Date(result.calculatedAt).toLocaleString("fr-FR")
    : null;

  return (
    <div className="space-y-6">
      {/* En-tête session */}
      <div className={cn(appCardSurface, "p-6")}>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-bold text-gray-900">
            Détail de la session
          </h1>
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
            Complétée
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <InfoItem
            label="Patient"
            value={`${patient?.firstName ?? ""} ${patient?.lastName ?? ""}`}
          />
          <InfoItem label="Exercice" value={exercise?.name ?? "—"} />
          <InfoItem label="Date" value={formattedDate} />
          <InfoItem label="Mode" value="Test unique" />
          <InfoItem label="Statut" value="Complétée" />
          <InfoItem label="Formule" value={result?.formulaVersion ?? "—"} />
        </div>
      </div>

      {/* Données saisies */}
      {entry && (
        <div className={cn(appCardSurface, "p-6")}>
          <h2 className="mb-4 text-base font-semibold text-gray-800">
            Données de la session
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <InfoItem label="Charge" value={`${Number(entry.load).toFixed(2)} kg`} />
            <InfoItem label="Répétitions" value={`${entry.reps}`} />
            {session.notes && (
              <div className="col-span-2">
                <InfoItem label="Notes" value={session.notes} />
              </div>
            )}
          </div>

          {/* Prérequis confirmés */}
          <div className="mt-4 flex gap-4">
            <Checkbox
              checked={session.amplitudeConfirmed}
              label="Amplitude conservée"
            />
            <Checkbox
              checked={session.tempoConfirmed}
              label="Tempo conservé"
            />
          </div>
        </div>
      )}

      {/* Résultats 1RM */}
      {result && (
        <div className={cn(appCardSurface, "p-6")}>
          <h2 className="mb-4 text-base font-semibold text-gray-800">
            Résultats 1RM
          </h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-gray-50 px-3 py-3 text-center">
              <div className="text-xs text-gray-500">%1RM utilisé</div>
              <div className="mt-1 text-lg font-bold text-gray-900">
                {result.percentOneRM !== null
                  ? `${Number(result.percentOneRM).toFixed(1)}%`
                  : "—"}
              </div>
            </div>
            <div className="rounded-xl bg-blue-50 px-3 py-3 text-center">
              <div className="text-xs text-gray-500">1RM exact</div>
              <div className="mt-1 text-lg font-bold text-blue-900">
                {Number(result.oneRM).toFixed(2)} kg
              </div>
            </div>
            <div className="rounded-xl bg-blue-100 px-3 py-3 text-center">
              <div className="text-xs text-gray-500">1RM arrondi</div>
              <div className="mt-1 text-lg font-bold text-blue-700">
                {Number(result.oneRMRounded).toFixed(2)} kg
              </div>
            </div>
          </div>

          {formattedCalculatedAt && (
            <p className="mt-3 text-right text-xs text-gray-400">
              Calculé le {formattedCalculatedAt}
            </p>
          )}
        </div>
      )}

      {/* Zones d'entraînement */}
      {zones.length > 0 && (
        <div className={cn(appCardSurface, "p-6")}>
          <h2 className="mb-4 text-base font-semibold text-gray-800">
            Zones d&apos;entraînement
          </h2>
          <div className="space-y-3">
            {zones.map((zone) => (
              <TrainingZoneRow
                key={zone.name}
                zone={{
                  name: zone.name,
                  minPercent: Number(zone.minPercentOneRM ?? 0),
                  maxPercent:
                    zone.maxPercentOneRM !== null
                      ? Number(zone.maxPercentOneRM)
                      : null,
                  minLoad: Number(zone.minLoad),
                  maxLoad:
                    zone.maxLoad !== null ? Number(zone.maxLoad) : null,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Avertissement fatigue non masquable (AC#12) */}
      <FatigueWarning />

      {/* Placeholder fonctionnalités story 4.3 */}
      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 px-4 py-3 text-center text-xs text-gray-400">
        Gestion complète (modification, suppression) disponible dans la story
        4.3.
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-gray-900">{value}</div>
    </div>
  );
}

function Checkbox({ checked, label }: { checked: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-700">
      <div
        className={cn(
          "flex h-4 w-4 items-center justify-center rounded border",
          checked ? "border-green-500 bg-green-500" : "border-gray-300",
        )}
      >
        {checked && (
          <svg
            className="h-2.5 w-2.5 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              d="M5 13l4 4L19 7"
            />
          </svg>
        )}
      </div>
      {label}
    </div>
  );
}
