'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Pencil, Archive, Globe } from 'lucide-react'
import { appCardSurface } from '@/lib/design-tokens'
import { slideUp } from '@/lib/animations'
import type { ExerciseDto, ExercisesListResponse } from '@/lib/exercise-types'
import { EXERCISE_CATEGORY_LABELS, EXERCISE_CATEGORY_COLORS } from '@/lib/exercise-types'
import { CreateExerciseDialog } from '@/components/organisms/settings/CreateExerciseDialog'
import { EditExerciseDialog } from '@/components/organisms/settings/EditExerciseDialog'
import { ArchiveExerciseConfirm } from '@/components/organisms/settings/ArchiveExerciseConfirm'

interface ExerciseLibraryClientProps {
  initialData: ExercisesListResponse
}

interface SuccessNotification {
  id: number
  message: string
}

export function ExerciseLibraryClient({ initialData }: ExerciseLibraryClientProps) {
  const [globals] = useState<ExerciseDto[]>(initialData.globals)
  const [custom, setCustom] = useState<ExerciseDto[]>(initialData.custom)
  const [createOpen, setCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<ExerciseDto | null>(null)
  const [archiveTarget, setArchiveTarget] = useState<ExerciseDto | null>(null)
  const [notifications, setNotifications] = useState<SuccessNotification[]>([])
  const [nextNotifId, setNextNotifId] = useState(0)

  const addNotification = (message: string) => {
    const id = nextNotifId
    setNextNotifId((n) => n + 1)
    setNotifications((prev) => [...prev, { id, message }])
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id))
    }, 3500)
  }

  const handleCreated = (exercise: ExerciseDto) => {
    setCustom((prev) => [...prev, exercise].sort((a, b) => a.name.localeCompare(b.name)))
    addNotification(`"${exercise.name}" a été ajouté à votre bibliothèque.`)
  }

  const handleUpdated = (exercise: ExerciseDto) => {
    setCustom((prev) =>
      prev
        .map((e) => (e.id === exercise.id ? exercise : e))
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
  }

  const handleArchived = (exerciseId: string) => {
    const archived = custom.find((e) => e.id === exerciseId)
    setCustom((prev) => prev.filter((e) => e.id !== exerciseId))
    if (archived) addNotification(`"${archived.name}" a été archivé.`)
  }

  return (
    <main className="h-full min-w-0 w-full overflow-y-auto bg-[#F9FAFB]">
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col gap-8 px-6 py-8 lg:px-8">
        {/* Titre de la page */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bibliothèque d&apos;exercices</h1>
          <p className="mt-1 text-sm text-gray-500">
            Consultez les exercices prédéfinis et gérez vos exercices personnalisés.
          </p>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {notifications.map((notif) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-medium text-green-700"
            >
              ✓ {notif.message}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Section 1 — Exercices prédéfinis */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <Globe className="h-5 w-5 text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900">
              Exercices prédéfinis ({globals.length})
            </h2>
          </div>
          <p className="mb-4 text-sm text-gray-500">
            Ces exercices sont fournis par kenimi et ne peuvent pas être modifiés.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {globals.map((exercise, i) => (
              <motion.li
                key={exercise.id}
                variants={slideUp}
                initial="hidden"
                animate="visible"
                transition={{ delay: i * 0.03 }}
                className={`${appCardSurface} p-4`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium text-gray-900">{exercise.name}</span>
                  {exercise.category && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${EXERCISE_CATEGORY_COLORS[exercise.category]}`}
                    >
                      {EXERCISE_CATEGORY_LABELS[exercise.category]}
                    </span>
                  )}
                </div>
                {exercise.muscleGroups && (
                  <p className="mt-1 text-xs text-gray-400">{exercise.muscleGroups}</p>
                )}
              </motion.li>
            ))}
          </ul>
        </section>

        {/* Section 2 — Mes exercices */}
        <section>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-gray-900">
              Mes exercices ({custom.length})
            </h2>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-[#007AFF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0062cc]"
            >
              <Plus className="h-4 w-4" />
              Ajouter un exercice
            </button>
          </div>

          {custom.length === 0 ? (
            <div className={`${appCardSurface} flex flex-col items-center justify-center gap-2 p-10 text-center`}>
              <p className="text-sm text-gray-500">
                Vous n&apos;avez pas encore créé d&apos;exercice personnalisé.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-2 rounded-xl bg-[#007AFF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0062cc]"
              >
                Créer mon premier exercice
              </button>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              <AnimatePresence>
                {custom.map((exercise, i) => (
                  <motion.li
                    key={exercise.id}
                    variants={slideUp}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                    transition={{ delay: i * 0.03 }}
                    className={`${appCardSurface} p-4`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-gray-900">{exercise.name}</span>
                      {exercise.category && (
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${EXERCISE_CATEGORY_COLORS[exercise.category]}`}
                        >
                          {EXERCISE_CATEGORY_LABELS[exercise.category]}
                        </span>
                      )}
                    </div>
                    {exercise.muscleGroups && (
                      <p className="mt-1 text-xs text-gray-400">{exercise.muscleGroups}</p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditTarget(exercise)}
                        className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:border-gray-300 hover:bg-gray-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => setArchiveTarget(exercise)}
                        className="flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-1.5 text-xs font-medium text-red-500 transition hover:border-red-200 hover:bg-red-50"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Archiver
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>

      {/* Dialogues */}
      <CreateExerciseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />
      <EditExerciseDialog
        exercise={editTarget}
        onOpenChange={(open) => { if (!open) setEditTarget(null) }}
        onUpdated={handleUpdated}
      />
      <ArchiveExerciseConfirm
        exercise={archiveTarget}
        onOpenChange={(open) => { if (!open) setArchiveTarget(null) }}
        onArchived={handleArchived}
      />
    </main>
  )
}
