"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Archive, Lock, Search, X, Dumbbell } from "lucide-react";
import { slideUp } from "@/lib/animations";
import type { ExerciseDto, ExercisesListResponse } from "@/lib/exercise-types";
import {
  EXERCISE_CATEGORY_LABELS,
  EXERCISE_CATEGORY_COLORS,
} from "@/lib/exercise-types";
import { CreateExerciseDialog } from "@/components/organisms/settings/CreateExerciseDialog";
import { EditExerciseDialog } from "@/components/organisms/settings/EditExerciseDialog";
import { ArchiveExerciseConfirm } from "@/components/organisms/settings/ArchiveExerciseConfirm";

interface ExerciseLibraryClientProps {
  initialData: ExercisesListResponse;
}

interface SuccessNotification {
  id: string;
  message: string;
}

// ── Carte exercice ────────────────────────────────────────────────────────────
function ExerciseCard({
  exercise,
  isGlobal = false,
  onEdit,
  onArchive,
  index,
}: {
  exercise: ExerciseDto;
  isGlobal?: boolean;
  onEdit?: () => void;
  onArchive?: () => void;
  index: number;
}) {
  return (
    <motion.div
      variants={slideUp}
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
      transition={{ delay: index * 0.025 }}
      className="group relative flex flex-col rounded-2xl bg-white border border-gray-100 shadow-sm p-5 gap-3 hover:shadow-md hover:border-gray-200 transition-all duration-200"
    >
      {/* Nom + cadenas */}
      <div className="flex items-start justify-between gap-3 min-h-10">
        <p className="font-semibold text-gray-900 text-sm leading-snug">
          {exercise.name}
        </p>
        {isGlobal && (
          <Lock className="h-3.5 w-3.5 text-gray-300 shrink-0 mt-0.5" />
        )}
      </div>

      {/* Badge catégorie */}
      {exercise.category ? (
        <span
          className={`self-start rounded-lg px-2.5 py-1 text-xs font-medium ${EXERCISE_CATEGORY_COLORS[exercise.category]}`}
        >
          {EXERCISE_CATEGORY_LABELS[exercise.category]}
        </span>
      ) : (
        <span className="self-start rounded-lg px-2.5 py-1 text-xs font-medium bg-gray-50 text-gray-400">
          Non catégorisé
        </span>
      )}

      {/* Groupes musculaires */}
      {exercise.muscleGroups && (
        <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
          {exercise.muscleGroups}
        </p>
      )}

      {/* Actions (exercices perso uniquement) */}
      {!isGlobal && (
        <div className="flex gap-2 mt-auto pt-1 border-t border-gray-50">
          <button
            type="button"
            onClick={onEdit}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-gray-500 transition hover:bg-gray-50 hover:text-gray-800"
          >
            <Pencil className="h-3.5 w-3.5" />
            Modifier
          </button>
          <div className="w-px bg-gray-100" />
          <button
            type="button"
            onClick={onArchive}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-red-400 transition hover:bg-red-50 hover:text-red-600"
          >
            <Archive className="h-3.5 w-3.5" />
            Archiver
          </button>
        </div>
      )}
    </motion.div>
  );
}

// ── Page principale ───────────────────────────────────────────────────────────
export function ExerciseLibraryClient({
  initialData,
}: ExerciseLibraryClientProps) {
  const [globals] = useState<ExerciseDto[]>(initialData.globals);
  const [custom, setCustom] = useState<ExerciseDto[]>(initialData.custom);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ExerciseDto | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ExerciseDto | null>(null);
  const [notifications, setNotifications] = useState<SuccessNotification[]>([]);
  const [search, setSearch] = useState("");

  const addNotification = (message: string) => {
    const id = crypto.randomUUID();
    setNotifications((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 3500);
  };

  const handleCreated = (exercise: ExerciseDto) => {
    setCustom((prev) =>
      [...prev, exercise].sort((a, b) => a.name.localeCompare(b.name)),
    );
    addNotification(`"${exercise.name}" a été ajouté à votre bibliothèque.`);
  };

  const handleUpdated = (exercise: ExerciseDto) => {
    setCustom((prev) =>
      prev
        .map((e) => (e.id === exercise.id ? exercise : e))
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
  };

  const handleArchived = (exerciseId: string) => {
    const archived = custom.find((e) => e.id === exerciseId);
    setCustom((prev) => prev.filter((e) => e.id !== exerciseId));
    if (archived) addNotification(`"${archived.name}" a été archivé.`);
  };

  const q = search.toLowerCase();
  const allExercises: (ExerciseDto & { isGlobal: boolean })[] = [
    ...globals.map((e) => ({ ...e, isGlobal: true })),
    ...custom.map((e) => ({ ...e, isGlobal: false })),
  ].filter((e) => e.name.toLowerCase().includes(q));

  return (
    <main className="h-full min-w-0 w-full flex flex-col overflow-hidden bg-[#F9FAFB]">
      {/* ── Header page (statique) ───────────────────────────────────────── */}
      <div className="shrink-0 px-6 pt-8 pb-0 lg:px-8">
        <div className="flex items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007AFF]/10">
              <Dumbbell className="h-5 w-5 text-[#007AFF]" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              Bibliothèque d&apos;exercices
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="hidden md:flex shrink-0 items-center gap-2 rounded-xl bg-[#007AFF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0062cc] active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Créer un exercice
          </button>
        </div>
        <p className="mt-1 text-sm text-gray-500 pl-12">
          {globals.length + custom.length} exercices disponibles ·{" "}
          {custom.length} personnalisé{custom.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* ── Notifications ────────────────────────────────────────────────── */}
      <AnimatePresence>
        {notifications.map((notif) => (
          <motion.div
            key={notif.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="shrink-0 mx-6 mt-3 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-medium text-green-700 lg:mx-8"
          >
            ✓ {notif.message}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* ── Toolbar : recherche + bouton (sticky sur mobile) ─────────────── */}
      <div className="flew justify-between shrink-0 sticky top-0 z-10 flex items-center gap-3 px-6 py-4 bg-[#F9FAFB]/95 backdrop-blur-sm border-b border-gray-100 lg:px-8 lg:static lg:border-none lg:bg-transparent lg:backdrop-blur-none lg:pt-5 lg:pb-4">
        {/* Barre de recherche — prend tout l'espace restant */}
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un exercice…"
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm text-gray-900 placeholder-gray-400 shadow-sm transition focus:border-[#007AFF]/50 focus:outline-none focus:ring-2 focus:ring-[#007AFF]/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Grille scrollable ─────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 pb-8 lg:px-8">
        {allExercises.length === 0 ? (
          <p className="mt-6 text-sm text-gray-400">
            Aucun exercice ne correspond à &quot;{search}&quot;.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 grid-cols-1 [@media(min-width:430px)]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
            <AnimatePresence>
              {allExercises.map((exercise, i) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  isGlobal={exercise.isGlobal}
                  index={i}
                  onEdit={
                    exercise.isGlobal
                      ? undefined
                      : () => setEditTarget(exercise)
                  }
                  onArchive={
                    exercise.isGlobal
                      ? undefined
                      : () => setArchiveTarget(exercise)
                  }
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* ── Dialogues ────────────────────────────────────────────────────── */}
      <CreateExerciseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />
      <EditExerciseDialog
        exercise={editTarget}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        onUpdated={handleUpdated}
      />
      <ArchiveExerciseConfirm
        exercise={archiveTarget}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        onArchived={handleArchived}
      />
      {/* ── FAB mobile ───────────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setCreateOpen(true)}
        className="md:hidden fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#007AFF] text-white shadow-lg shadow-black/10 transition hover:bg-[#0066CC] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#007AFF]/25"
        aria-label="Créer un exercice"
      >
        <Plus className="h-5 w-5" aria-hidden />
      </button>
    </main>
  );
}
