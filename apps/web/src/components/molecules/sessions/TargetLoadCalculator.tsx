"use client";

import { useState } from "react";
import { polynomialNuzzo2024, roundLoad } from "@kenimi/shared/calculations";
import { inputBase } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";
import { FatigueWarning } from "./FatigueWarning";

interface TargetLoadCalculatorProps {
  oneRM: number;
  roundingStep: 0.25 | 0.5 | 1.0 | 2.5;
  defaultRER?: number;
}

export function TargetLoadCalculator({
  oneRM,
  roundingStep,
  defaultRER = 2,
}: TargetLoadCalculatorProps) {
  const [targetReps, setTargetReps] = useState<number>(5);
  const [rer, setRer] = useState<number>(defaultRER);

  const effectiveReps = targetReps + rer;
  const clampedReps = Math.min(36, Math.max(1, effectiveReps));
  const isRepsClamped = effectiveReps !== clampedReps;
  const percent = polynomialNuzzo2024(clampedReps);
  const targetLoad = (oneRM * percent) / 100;
  const targetLoadRounded = roundLoad(targetLoad, roundingStep);
  const hasResult = targetLoad > 0;

  return (
    <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
      <p className="text-sm font-semibold text-blue-800">
        Calculateur de charge cible
      </p>

      <div className="flex gap-3">
        <div className="flex-1 space-y-1">
          <label className="text-xs text-gray-600">Répétitions cibles</label>
          <input
            type="number"
            min={1}
            max={30}
            value={targetReps}
            onChange={(e) =>
              setTargetReps(Math.min(30, Math.max(1, Number(e.target.value))))
            }
            className={cn(inputBase, "text-center")}
          />
        </div>
        <div className="flex-1 space-y-1">
          <label className="text-xs text-gray-600">RER (0–10)</label>
          <input
            type="number"
            min={0}
            max={10}
            value={rer}
            onChange={(e) =>
              setRer(Math.min(10, Math.max(0, Number(e.target.value))))
            }
            className={cn(inputBase, "text-center")}
          />
        </div>
      </div>

      {hasResult && (
        <div className="space-y-1 rounded-lg bg-white/80 p-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Charge exacte</span>
            <span className="font-semibold text-gray-900">
              {targetLoad.toFixed(2)} kg
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Charge arrondie</span>
            <span className="font-bold text-blue-700">
              {targetLoadRounded.toFixed(2)} kg
            </span>
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>Reps effectives (cibles + RER)</span>
            <span>{effectiveReps} reps — {percent.toFixed(1)} %1RM</span>
          </div>
          {isRepsClamped && (
            <p className="mt-1 text-xs text-amber-700">
              ⚠️ Les reps effectives ({effectiveReps}) dépassent la plage du polynôme Nuzzo 2024 (max 36). Le calcul est basé sur 36 reps.
            </p>
          )}
        </div>
      )}

      {/* Avertissement fatigue permanent non masquable — AC#7 */}
      <FatigueWarning />
    </div>
  );
}
