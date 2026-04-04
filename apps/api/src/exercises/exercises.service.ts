import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common'
import { DatabaseService } from '../database/database.service'
import { exercises } from '@kenimi/shared'
import { and, eq, isNull, asc } from 'drizzle-orm'
import { CreateExerciseDto } from './dto/create-exercise.dto'
import { UpdateExerciseDto } from './dto/update-exercise.dto'

@Injectable()
export class ExercisesService {
  constructor(private readonly db: DatabaseService) {}

  async list(tenantId: string) {
    const [globals, custom] = await Promise.all([
      this.db.db
        .select()
        .from(exercises)
        .where(
          and(
            eq(exercises.isGlobal, true),
            eq(exercises.isActive, true),
            isNull(exercises.deletedAt),
          ),
        )
        .orderBy(asc(exercises.sortOrder), asc(exercises.name)),
      this.db.db
        .select()
        .from(exercises)
        .where(
          and(
            eq(exercises.tenantId, tenantId),
            eq(exercises.isGlobal, false),
            eq(exercises.isActive, true),
            isNull(exercises.deletedAt),
          ),
        )
        .orderBy(asc(exercises.name)),
    ])

    return { globals, custom }
  }

  async findOne(tenantId: string, id: string): Promise<typeof exercises.$inferSelect> {
    const [exercise] = await this.db.db
      .select()
      .from(exercises)
      .where(and(eq(exercises.id, id), isNull(exercises.deletedAt)))
      .limit(1)

    if (!exercise) throw new NotFoundException('EXERCISE_NOT_FOUND')

    // Un exercice global est accessible à tous ; un exercice perso n'est accessible qu'à son tenant
    if (!exercise.isGlobal && exercise.tenantId !== tenantId) {
      throw new NotFoundException('EXERCISE_NOT_FOUND')
    }

    return exercise
  }

  async create(tenantId: string, userId: string, dto: CreateExerciseDto) {
    // Vérifier l'unicité du nom au sein du tenant
    const [existing] = await this.db.db
      .select({ id: exercises.id })
      .from(exercises)
      .where(
        and(
          eq(exercises.tenantId, tenantId),
          eq(exercises.name, dto.name),
          isNull(exercises.deletedAt),
        ),
      )
      .limit(1)

    if (existing) throw new ConflictException('EXERCISE_NAME_CONFLICT')

    const [created] = await this.db.db
      .insert(exercises)
      .values({
        tenantId,
        createdByUserId: userId,
        name: dto.name,
        description: dto.description ?? null,
        muscleGroups: dto.muscleGroups ?? null,
        category: dto.category ?? null,
        isGlobal: false,
        isActive: true,
      })
      .returning()

    return created
  }

  async update(tenantId: string, id: string, dto: UpdateExerciseDto) {
    const exercise = await this.findOne(tenantId, id)

    if (exercise.isGlobal) throw new ForbiddenException('FORBIDDEN')
    if (exercise.tenantId !== tenantId) throw new ForbiddenException('FORBIDDEN')

    // Vérifier l'unicité du nom si le nom change
    if (dto.name && dto.name !== exercise.name) {
      const [existing] = await this.db.db
        .select({ id: exercises.id })
        .from(exercises)
        .where(
          and(
            eq(exercises.tenantId, tenantId),
            eq(exercises.name, dto.name),
            isNull(exercises.deletedAt),
          ),
        )
        .limit(1)
      if (existing) throw new ConflictException('EXERCISE_NAME_CONFLICT')
    }

    const [updated] = await this.db.db
      .update(exercises)
      .set({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.muscleGroups !== undefined && { muscleGroups: dto.muscleGroups }),
        updatedAt: new Date(),
      })
      .where(eq(exercises.id, id))
      .returning()

    return updated
  }

  async archive(tenantId: string, id: string) {
    const exercise = await this.findOne(tenantId, id)

    if (exercise.isGlobal) throw new ForbiddenException('FORBIDDEN')
    if (exercise.tenantId !== tenantId) throw new ForbiddenException('FORBIDDEN')

    const [archived] = await this.db.db
      .update(exercises)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(exercises.id, id))
      .returning()

    return archived
  }
}
