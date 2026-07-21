// Script standalone — s'exécute directement avec Bun, pas via NestJS
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { exercises } from '@kenimi/shared'
import { eq } from 'drizzle-orm'

const GLOBAL_EXERCISES = [
  { name: 'Squat',               category: 'lower_body' as const, muscleGroups: 'Quadriceps, ischio-jambiers, fessiers',              sortOrder: 1  },
  { name: 'Leg press',           category: 'lower_body' as const, muscleGroups: 'Quadriceps, ischio-jambiers, fessiers',              sortOrder: 2  },
  { name: 'Fente',               category: 'lower_body' as const, muscleGroups: 'Quadriceps, fessiers',                               sortOrder: 3  },
  { name: 'Extension genou',     category: 'lower_body' as const, muscleGroups: 'Quadriceps',                                         sortOrder: 4  },
  { name: 'Flexion genou',       category: 'lower_body' as const, muscleGroups: 'Ischio-jambiers',                                    sortOrder: 5  },
  { name: 'Développé couché',    category: 'upper_body' as const, muscleGroups: 'Pectoraux, triceps, deltoïde antérieur',             sortOrder: 6  },
  { name: 'Tirage vertical',     category: 'upper_body' as const, muscleGroups: 'Grand dorsal, biceps',                              sortOrder: 7  },
  { name: 'Rowing',              category: 'upper_body' as const, muscleGroups: 'Grand dorsal, rhomboïdes, biceps',                   sortOrder: 8  },
  { name: 'Développé épaule',    category: 'upper_body' as const, muscleGroups: 'Deltoïde, triceps',                                  sortOrder: 9  },
  { name: 'Biceps curl',         category: 'upper_body' as const, muscleGroups: 'Biceps brachial',                                   sortOrder: 10 },
  { name: 'Triceps extension',   category: 'upper_body' as const, muscleGroups: 'Triceps brachial',                                  sortOrder: 11 },
  { name: 'Gainage planaire',    category: 'core'       as const, muscleGroups: 'Abdominaux, érecteurs du rachis',                   sortOrder: 12 },
  { name: 'Soulevé de terre',    category: 'full_body'  as const, muscleGroups: 'Ischio-jambiers, fessiers, érecteurs, trapèzes',    sortOrder: 13 },
]

async function seed() {
  const databaseUrl = process.env['DATABASE_URL']
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required')
  }

  const client = postgres(databaseUrl)
  const db = drizzle(client)

  console.log('Seeding 13 exercices globaux...')

  for (const exercise of GLOBAL_EXERCISES) {
    // Upsert idempotent : insérer seulement si (name, isGlobal=true) n'existe pas déjà
    // onConflictDoNothing() s'appuie sur l'index partiel exercises_global_name_unique
    await db
      .insert(exercises)
      .values({
        ...exercise,
        isGlobal: true,
        tenantId: null,
        createdByUserId: null,
      })
      .onConflictDoNothing()
  }

  const globalExercises = await db
    .select()
    .from(exercises)
    .where(eq(exercises.isGlobal, true))

  console.log(`OK — ${globalExercises.length} exercices globaux en base`)
  await client.end()
}

seed().catch((err: unknown) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
