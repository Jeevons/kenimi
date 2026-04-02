"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { Matcher } from "react-day-picker";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { inputBase } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

/** Parse `YYYY-MM-DD` en date locale (évite le décalage UTC de `new Date(string)`). */
export function parseIsoDateLocal(iso: string): Date | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const parts = iso.split("-").map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (y === undefined || m === undefined || d === undefined) return undefined;
  return new Date(y, m - 1, d);
}

export interface DatePickerProps {
  id?: string;
  name?: string;
  /** Valeur contrôlée `YYYY-MM-DD` ou chaîne vide. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  /** Borne minimale (incluse). */
  fromDate?: Date;
  /** Borne maximale (incluse), ex. aujourd’hui pour une date de naissance. */
  toDate?: Date;
  /** Affiche l’action pour vider la date (champs optionnels). */
  allowClear?: boolean;
  /** Mois affiché à l’ouverture si aucune valeur. */
  defaultMonthFallback?: Date;
}

function dateToIsoLocal(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function DatePicker({
  id,
  name,
  value,
  onChange,
  disabled = false,
  placeholder = "Choisir une date",
  className,
  fromDate,
  toDate,
  allowClear = true,
  defaultMonthFallback,
}: DatePickerProps) {
  const selected = useMemo(() => parseIsoDateLocal(value), [value]);
  const displayValue = useMemo(() => {
    if (!selected) return "";
    return format(selected, "dd / MM / yyyy", { locale: fr });
  }, [selected]);

  const [open, setOpen] = useState(false);
  const monthFallback = useMemo<Date>(() => {
    // Si pas de valeur: ouvrir sur une date "utile" (aujourd'hui ou toDate),
    // pas sur fromDate (sinon DOB démarre à 1900).
    return selected ?? defaultMonthFallback ?? toDate ?? new Date();
  }, [selected, defaultMonthFallback, toDate]);

  const [month, setMonth] = useState<Date | undefined>(monthFallback);

  useEffect(() => {
    if (!open) return;
    setMonth(monthFallback);
  }, [open, monthFallback]);

  const yearRange = useMemo(() => {
    const fromYear = fromDate?.getFullYear();
    const toYear = toDate?.getFullYear();
    return { fromYear, toYear };
  }, [fromDate, toDate]);

  const disabledDays = useMemo<Matcher[] | undefined>(() => {
    const matchers: Matcher[] = [];
    if (fromDate) matchers.push({ before: fromDate });
    if (toDate) matchers.push({ after: toDate });
    return matchers.length ? matchers : undefined;
  }, [fromDate, toDate]);

  const triggerRef = useRef<HTMLButtonElement>(null);

  // Ferme le popover dès qu'un ancêtre scrollable défile (même comportement
  // que useDismiss({ ancestorScroll: true }) de floating-ui).
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const scrollables: EventTarget[] = [];
    let el: Element | null = triggerRef.current;
    while (el) {
      const { overflow, overflowY, overflowX } = window.getComputedStyle(el);
      if (/(auto|scroll)/.test(overflow + overflowY + overflowX)) {
        scrollables.push(el);
      }
      el = el.parentElement;
    }
    // On n'ajoute PAS window : avec capture:true, window attraperait aussi
    // les scrolls internes aux panels floating-ui (ex. scrollIntoView dans le
    // Select "année"), ce qui fermerait le popover au faux positif.
    // Les éléments scrollables remontés suffisent (inclut document.documentElement
    // pour le scroll de page normal).
    scrollables.forEach((t) =>
      t.addEventListener("scroll", close, { passive: true, capture: true }),
    );
    return () => {
      scrollables.forEach((t) =>
        t.removeEventListener("scroll", close, { capture: true }),
      );
    };
  }, [open]);

  return (
    <div className={cn("w-full", className)}>
      <div className="relative flex gap-2">
        <Input
          id={id}
          name={name}
          value={displayValue}
          placeholder={placeholder}
          className={cn(inputBase, "h-auto pr-10")}
          readOnly
          disabled={disabled}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen(true);
            }
          }}
          onClick={() => {
            if (disabled) return;
            setOpen(true);
          }}
        />

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              ref={triggerRef}
              type="button"
              variant="ghost"
              className="absolute top-1/2 right-2 size-6 -translate-y-1/2"
              disabled={disabled}
            >
              <CalendarIcon className="size-3.5" />
              <span className="sr-only">Pick a date</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto overflow-hidden p-0"
            align="end"
            alignOffset={-8}
            sideOffset={10}
          >
            <Calendar
              mode="single"
              selected={selected}
              fromYear={yearRange.fromYear}
              toYear={yearRange.toYear}
              month={month}
              onMonthChange={setMonth}
              disabled={disabledDays}
              onSelect={(d: Date | undefined) => {
                if (!d) return;
                onChange(dateToIsoLocal(d));
                setOpen(false);
              }}
            />

            {allowClear && selected && (
              <div className="border-t px-3 py-2">
                <button
                  type="button"
                  className="w-full rounded-md py-1.5 text-center text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  onClick={() => onChange("")}
                >
                  Effacer la date
                </button>
              </div>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
