import { ZoneBar, type ZoneBarColor } from "@/components/atoms/ZoneBar";

export interface TrainingZoneData {
  name: string;
  minPercent: number;
  maxPercent: number | null;
  minLoad: number;
  maxLoad: number | null;
}

const ZONE_CONFIG: Record<
  string,
  { color: ZoneBarColor; label: string; widthPercent: number }
> = {
  "puissance-vitesse": {
    color: "orange",
    label: "Puissance – Vitesse",
    widthPercent: 40,
  },
  "puissance-force": {
    color: "amber",
    label: "Puissance – Force",
    widthPercent: 55,
  },
  "force-maximale": {
    color: "red",
    label: "Force maximale",
    widthPercent: 100,
  },
  "hypertrophie-potentielle": {
    color: "blue",
    label: "Hypertrophie potentielle",
    widthPercent: 65,
  },
};

interface TrainingZoneRowProps {
  zone: TrainingZoneData;
}

export function TrainingZoneRow({ zone }: TrainingZoneRowProps) {
  const config = ZONE_CONFIG[zone.name] ?? {
    color: "blue" as ZoneBarColor,
    label: zone.name,
    widthPercent: 50,
  };

  const percentLabel =
    zone.maxPercent !== null
      ? `${zone.minPercent} – ${zone.maxPercent} %`
      : `${zone.minPercent} %+`;

  const kgLabel =
    zone.maxLoad !== null
      ? `${zone.minLoad.toFixed(1)} – ${zone.maxLoad.toFixed(1)} kg`
      : `${zone.minLoad.toFixed(1)} kg+`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium text-gray-800">
          {config.label}
        </span>
        <div className="flex shrink-0 items-center gap-3 text-xs text-gray-500">
          <span>{percentLabel}</span>
          <span className="font-semibold text-gray-700">{kgLabel}</span>
        </div>
      </div>
      <ZoneBar color={config.color} widthPercent={config.widthPercent} label={config.label} />
    </div>
  );
}
