"use client";

import { calculateOneRMSingle, calculateTrainingZones, roundLoad } from "@kenimi/shared";
import { TrainingZoneRow } from "@/components/molecules/sessions/TrainingZoneRow";
import { TargetLoadCalculator } from "@/components/molecules/sessions/TargetLoadCalculator";
import { ZoneBarSkeleton } from "@/components/atoms/ZoneBar";
import { appCardSurface } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

interface ResultsPanelProps {
  load: number | null;
  reps: number | null;
  roundingStep: 0.25 | 0.5 | 1.0 | 2.5;
  defaultRER?: number;
}

export function ResultsPanel({
  load,
  reps,
  roundingStep,
  defaultRER = 2,
}: ResultsPanelProps) {
  const hasValidInput =
    load !== null &&
    reps !== null &&
    load > 0 &&
    reps >= 1 &&
    reps <= 100;

  if (!hasValidInput) {
    return (
      <div
        className={cn(
          appCardSurface,
          "flex items-center justify-center p-8 text-center",
        )}
      >
        <p className="text-sm text-gray-400">
          Saisissez une charge et des répétitions pour voir les résultats.
        </p>
      </div>
    );
  }

  // Calcul côté client — source de vérité visuelle (AC#2)
  const calc = calculateOneRMSingle(load, reps);
  const oneRMRounded = roundLoad(calc.oneRM, roundingStep);
  const zones = calculateTrainingZones(calc.oneRM);

  return (
    <div className={cn(appCardSurface, "space-y-5 p-6")}>
      {/* En-tête résultats 1RM */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-gray-700">
          Résultats 1RM
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-gray-50 px-3 py-3 text-center">
            <div className="text-xs text-gray-500">%1RM utilisé</div>
            <div className="mt-1 text-lg font-bold text-gray-900">
              {calc.percentOneRM.toFixed(1)}%
            </div>
          </div>
          <div className="rounded-xl bg-blue-50 px-3 py-3 text-center">
            <div className="text-xs text-gray-500">1RM exact</div>
            <div className="mt-1 text-lg font-bold text-blue-900">
              {calc.oneRM.toFixed(2)} kg
            </div>
          </div>
          <div className="rounded-xl bg-blue-100 px-3 py-3 text-center">
            <div className="text-xs text-gray-500">1RM arrondi</div>
            <div className="mt-1 text-lg font-bold text-blue-700">
              {oneRMRounded.toFixed(2)} kg
            </div>
          </div>
        </div>
      </div>

      {/* Zones d'entraînement (AC#3) */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-gray-700">
          Zones d&apos;entraînement
        </h3>
        <div className="space-y-3">
          {zones.map((zone) => (
            <TrainingZoneRow key={zone.name} zone={zone} />
          ))}
        </div>
      </div>

      {/* Calculateur de charge cible (AC#6, #7) */}
      <TargetLoadCalculator
        oneRM={calc.oneRM}
        roundingStep={roundingStep}
        defaultRER={defaultRER}
      />
    </div>
  );
}

export function ResultsPanelSkeleton() {
  return (
    <div className={cn(appCardSurface, "space-y-5 p-6")}>
      <div className="space-y-2">
        <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
        {[0, 1, 2, 3].map((i) => (
          <ZoneBarSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
