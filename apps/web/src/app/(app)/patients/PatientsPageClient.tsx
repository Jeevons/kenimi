"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownAZ,
  ArrowDownZA,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Search,
  UserPlus,
} from "lucide-react";
import {
  PatientTable,
  PatientTableSkeleton,
} from "@/components/organisms/PatientTable";
import { Select, type SelectOption } from "@/components/atoms/Select";
import { API_URL } from "@/lib/api-url";
import type { PatientsListResponse } from "@/lib/patients-types";
import { cn } from "@/lib/utils";
import { AddPatientDialog } from "./AddPatientDialog";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { POPOVER_SURFACE_CLASSNAME } from "@/components/ui/popover-surface";

type ArchiveFilter = "active" | "archived" | "all";
type PortfolioFilter = "all" | "mine";
type SortOrder = "asc" | "desc";

export interface PatientsPageClientProps {
  currentUserId: string;
}

export function PatientsPageClient({ currentUserId }: PatientsPageClientProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [archive, setArchive] = useState<ArchiveFilter>("active");
  const [portfolio, setPortfolio] = useState<PortfolioFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PatientsListResponse | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    setPage(1);
  }, [archive, portfolio]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", "5");
        if (debouncedSearch) params.set("search", debouncedSearch);
        params.set("archive", archive);
        if (portfolio === "mine") params.set("assignedToUserId", currentUserId);
        params.set("sortBy", "lastName");
        params.set("sortOrder", sortOrder);
        const res = await fetch(
          `${API_URL}/api/v1/patients?${params.toString()}`,
          { credentials: "include" },
        );
        if (!res.ok) {
          throw new Error("Impossible de charger la liste des patients.");
        }
        const json: unknown = await res.json();
        if (cancelled) return;
        if (!json || typeof json !== "object" || !("data" in json)) {
          throw new Error("Réponse invalide.");
        }
        setData(json as PatientsListResponse);
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Erreur inconnue.");
          setData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, archive, portfolio, sortOrder, currentUserId]);

  const ARCHIVE_OPTIONS: SelectOption<ArchiveFilter>[] = [
    { value: "active", label: "Actifs" },
    { value: "archived", label: "Archivés" },
    { value: "all", label: "Tous" },
  ];

  const PORTFOLIO_OPTIONS: SelectOption<PortfolioFilter>[] = [
    { value: "all", label: "Tous les kinés" },
    { value: "mine", label: "Mon portefeuille" },
  ];

  const onCreated = useCallback(
    (patientId: string) => {
      router.push(`/patients/${patientId}`);
    },
    [router],
  );

  const pagination = data?.pagination;
  const canPrev = page > 1;
  const canNext = pagination ? page < pagination.totalPages : false;

  // Mobile settings menu (same pattern as MobileNav)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const {
    refs: settingsRefs,
    floatingStyles: settingsFloatingStyles,
    context: settingsContext,
  } = useFloating({
    open: settingsOpen,
    onOpenChange: setSettingsOpen,
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    placement: "bottom-end",
    whileElementsMounted: autoUpdate,
  });

  const settingsClick = useClick(settingsContext);
  const settingsDismiss = useDismiss(settingsContext);
  const settingsRole = useRole(settingsContext, { role: "menu" });
  const {
    getReferenceProps: getSettingsReferenceProps,
    getFloatingProps: getSettingsFloatingProps,
  } = useInteractions([settingsClick, settingsDismiss, settingsRole]);

  return (
    <main className="h-full min-w-0 w-full overflow-x-hidden bg-[#F9FAFB] overflow-y-auto md:flex md:flex-col md:overflow-y-hidden">
      <div className="mx-auto max-w-6xl px-4 py-8 pb-28 md:flex md:h-full md:min-h-0 md:flex-col md:px-6 md:pb-0 lg:px-8">
        <div className="mb-2 flex gap-4 items-center justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Patients
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Dossiers du cabinet — recherche, filtres et portefeuille.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="hidden md:inline-flex h-11 w-11 min-w-11 shrink-0 aspect-square items-center justify-center rounded-xl bg-[#007AFF] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0066CC] active:scale-[0.98] md:h-auto md:w-auto md:min-w-0 md:aspect-auto md:gap-2 md:rounded-2xl md:px-5 md:py-2.5"
            aria-label="Ajouter un patient"
          >
            <UserPlus className="h-4 w-4" />
            <span className="hidden md:inline">Ajouter un patient</span>
          </button>
        </div>

        <div className="sticky top-0 md:mb-2 z-30 space-y-3 bg-[#F9FAFB]/80 py-2 backdrop-blur-md transition-shadow">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                placeholder="Rechercher par prénom, nom ou pathologie…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full max-w-xl rounded-xl border border-gray-200/80 bg-white/90 py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm focus:border-[#007AFF]/40 focus:outline-none focus:ring-2 focus:ring-[#007AFF]/15"
                aria-label="Recherche patients"
              />
            </div>

            {/* Mobile settings: tri only */}
            <div className="md:hidden">
              <button
                ref={settingsRefs.setReference}
                type="button"
                {...getSettingsReferenceProps()}
                className={cn(
                  "inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200/80 bg-white/90 shadow-sm transition-colors hover:bg-gray-50",
                  settingsOpen && "border-gray-300 bg-gray-50 shadow-inner",
                )}
                aria-label="Réglages"
                aria-haspopup="menu"
                aria-expanded={settingsOpen}
              >
                <SlidersHorizontal
                  className="h-4 w-4 text-gray-700"
                  aria-hidden
                />
              </button>

              <FloatingPortal>
                <AnimatePresence>
                  {settingsOpen && (
                    <div
                      ref={settingsRefs.setFloating}
                      style={settingsFloatingStyles}
                      className="z-50 md:hidden"
                      {...getSettingsFloatingProps()}
                    >
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className={cn("w-72", POPOVER_SURFACE_CLASSNAME)}
                      >
                        <div className="px-2 py-2">
                          <div className="px-3 pb-2 pt-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                            Dossier
                          </div>
                          {ARCHIVE_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setArchive(opt.value);
                                setPage(1);
                                setSettingsOpen(false);
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                                archive === opt.value
                                  ? "bg-blue-50/60 text-blue-700 hover:bg-blue-50/60 hover:text-blue-700"
                                  : "text-gray-700 hover:bg-black/5",
                              )}
                            >
                              <span>{opt.label}</span>
                              {archive === opt.value && (
                                <span aria-hidden>✓</span>
                              )}
                            </button>
                          ))}

                          <div className="my-2 h-px bg-gray-100" />
                          <div className="px-3 pb-2 pt-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                            Tri
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOrder("asc");
                              setPage(1);
                              setSettingsOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                              sortOrder === "asc"
                                ? "bg-blue-50/60 text-blue-700 hover:bg-blue-50/60 hover:text-blue-700"
                                : "text-gray-700 hover:bg-black/5",
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <ArrowDownAZ className="h-4 w-4" aria-hidden />
                              Nom (A → Z)
                            </span>
                            {sortOrder === "asc" && <span aria-hidden>✓</span>}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSortOrder("desc");
                              setPage(1);
                              setSettingsOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                              sortOrder === "desc"
                                ? "bg-blue-50/60 text-blue-700 hover:bg-blue-50/60 hover:text-blue-700"
                                : "text-gray-700 hover:bg-black/5",
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <ArrowDownZA className="h-4 w-4" aria-hidden />
                              Nom (Z → A)
                            </span>
                            {sortOrder === "desc" && <span aria-hidden>✓</span>}
                          </button>

                          <div className="my-2 h-px bg-gray-100" />
                          <button
                            type="button"
                            onClick={() => {
                              setArchive("active");
                              setPortfolio("all");
                              setSortOrder("asc");
                              setPage(1);
                              setSettingsOpen(false);
                            }}
                            className="flex w-full items-center justify-center rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-black/5"
                          >
                            Réinitialiser
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </FloatingPortal>
            </div>

            {/* Desktop controls */}
            <div className="hidden md:flex md:flex-row md:items-center md:justify-end md:gap-2">
              <Select
                triggerWidth="hug"
                value={archive}
                onChange={(v) => {
                  setArchive(v);
                  setPage(1);
                }}
                options={ARCHIVE_OPTIONS}
                minFloatingWidthPx={120}
                className="min-w-[120px]"
              />
              <Select
                triggerWidth="hug"
                value={portfolio}
                onChange={(v) => {
                  setPortfolio(v);
                  setPage(1);
                }}
                options={PORTFOLIO_OPTIONS}
                minFloatingWidthPx={160}
                className="min-w-[160px]"
              />
              <div
                className="inline-flex justify-between px-2 h-10 w-16 shrink-0 items-center gap-1 rounded-xl border border-gray-200/50 bg-white/60 px-0.5"
                aria-label="Tri"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder("asc");
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-lg transition-colors",
                    sortOrder === "asc"
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-black/5",
                  )}
                  title="Tri par nom A → Z"
                  aria-label="Tri par nom A → Z"
                >
                  <ArrowDownAZ className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder("desc");
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-lg transition-colors",
                    sortOrder === "desc"
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-black/5",
                  )}
                  title="Tri par nom Z → A"
                  aria-label="Tri par nom Z → A"
                >
                  <ArrowDownZA className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile chips -> open filters sheet */}
          <div className="flex gap-2 overflow-x-auto pb-1 md:hidden">
            <button
              type="button"
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                portfolio === "all"
                  ? "border-[#007AFF]/30 bg-[#007AFF]/10 text-[#007AFF]"
                  : "border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50",
              )}
              onClick={() => {
                setPortfolio("all");
                setPage(1);
              }}
            >
              Tous les kinés
            </button>
            <button
              type="button"
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                portfolio === "mine"
                  ? "border-[#007AFF]/30 bg-[#007AFF]/10 text-[#007AFF]"
                  : "border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50",
              )}
              onClick={() => {
                setPortfolio("mine");
                setPage(1);
              }}
            >
              Mon portefeuille
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="flex flex-col md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-hidden">
          {pagination && pagination.total > 0 && (
            <div className="order-2 mt-4 flex flex-col items-center justify-between gap-3 md:order-1 md:mb-4 md:mt-0 md:flex-row">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canPrev || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Précédent
                </button>
                <button
                  type="button"
                  disabled={!canNext || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Suivant
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-gray-500">
                {pagination.total} patient{pagination.total > 1 ? "s" : ""} —
                page {pagination.page} / {pagination.totalPages}
              </p>
            </div>
          )}

          <div className="order-1 min-h-0 md:order-2 md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-hidden">
            <div className="md:flex-1 md:min-h-0 md:overflow-y-auto md:pb-16">
              {loading ? (
                <PatientTableSkeleton rows={5} />
              ) : (
                <PatientTable
                  patients={data?.data ?? []}
                  emptyMessage={
                    debouncedSearch
                      ? "Aucun résultat pour cette recherche."
                      : "Aucun patient pour l’instant. Ajoutez-en un avec le bouton ci-dessus."
                  }
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <AddPatientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        currentUserId={currentUserId}
        onCreated={onCreated}
      />

      <button
        type="button"
        onClick={() => setDialogOpen(true)}
        className="md:hidden fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#007AFF] text-white shadow-lg shadow-black/10 transition-colors hover:bg-[#0066CC] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#007AFF]/25"
        aria-label="Ajouter un patient"
      >
        <UserPlus className="h-5 w-5" aria-hidden />
      </button>
    </main>
  );
}
