import { cn } from "@/lib/utils";

export type ZoneBarColor = "orange" | "amber" | "red" | "blue";

const COLOR_CLASSES: Record<ZoneBarColor, string> = {
  orange: "bg-orange-400",
  amber: "bg-amber-400",
  red: "bg-red-500",
  blue: "bg-blue-400",
};

interface ZoneBarProps {
  color: ZoneBarColor;
  widthPercent: number;
  label?: string;
  className?: string;
}

export function ZoneBar({ color, widthPercent, label, className }: ZoneBarProps) {
  const clampedWidth = Math.min(100, Math.max(0, widthPercent));
  return (
    <div
      className={cn("relative h-2.5 w-full overflow-hidden rounded-full bg-gray-100", className)}
      aria-label={label}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-300", COLOR_CLASSES[color])}
        style={{ width: `${clampedWidth}%` }}
      />
    </div>
  );
}

export function ZoneBarSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("h-2.5 w-full animate-pulse rounded-full bg-gray-200", className)}
    />
  );
}
