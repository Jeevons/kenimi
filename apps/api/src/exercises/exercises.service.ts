import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { DatabaseService } from "../database/database.service";
import { exercises, users } from "@kenimi/shared";
import { and, eq, isNull, asc } from "drizzle-orm";
import { CreateExerciseDto } from "./dto/create-exercise.dto";
import { UpdateExerciseDto } from "./dto/update-exercise.dto";

@Injectable()
export class ExercisesService {
  constructor(private readonly db: DatabaseService) {}

  private async resolveAppUserId(
    betterAuthUserId: string,
    tenantId: string,
  ): Promise<string> {
    const [row] = await this.db.db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.betterAuthUserId, betterAuthUserId),
          eq(users.tenantId, tenantId),
        ),
      )
      .limit(1);
    if (!row) throw new NotFoundException("USER_NOT_FOUND");
    return row.id;
  }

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
    ]);

    return { globals, custom };
  }

  async findOne(
    tenantId: string,
    id: string,
  ): Promise<typeof exercises.$inferSelect> {
    const [exercise] = await this.db.db
      .select()
      .from(exercises)
      .where(and(eq(exercises.id, id), isNull(exercises.deletedAt)))
      .limit(1);

    if (!exercise) throw new NotFoundException("EXERCISE_NOT_FOUND");

    // Un exercice global est accessible à tous en lecture
    // Un exercice perso : 403 si mauvais tenant (ne révèle pas accidentellement l'existence)
    if (!exercise.isGlobal) {
      if (exercise.tenantId !== tenantId) {
        throw new ForbiddenException("FORBIDDEN");
      }
      // Un exercice archivé ne peut plus être récupéré pour mutation
      if (!exercise.isActive) {
        throw new NotFoundException("EXERCISE_NOT_FOUND");
      }
    }

    return exercise;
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
      .limit(1);

    if (existing) throw new ConflictException("EXERCISE_NAME_CONFLICT");

    const createdByUserId = await this.resolveAppUserId(userId, tenantId);

    const [created] = await this.db.db
      .insert(exercises)
      .values({
        tenantId,
        createdByUserId,
        name: dto.name,
        description: dto.description ?? null,
        muscleGroups: dto.muscleGroups ?? null,
        category: dto.category ?? null,
        isGlobal: false,
        isActive: true,
      })
      .returning();

    return created;
  }

  async update(tenantId: string, id: string, dto: UpdateExerciseDto) {
    // findOne lance ForbiddenException si mauvais tenant et NotFoundException si archivé
    const exercise = await this.findOne(tenantId, id);

    if (exercise.isGlobal) throw new ForbiddenException("FORBIDDEN");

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
        .limit(1);
      if (existing) throw new ConflictException("EXERCISE_NAME_CONFLICT");
    }

    const [updated] = await this.db.db
      .update(exercises)
      .set({
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.muscleGroups !== undefined && {
          muscleGroups: dto.muscleGroups,
        }),
        updatedAt: new Date(),
      })
      .where(and(eq(exercises.id, id), eq(exercises.tenantId, tenantId)))
      .returning();

    return updated;
  }

  async archive(tenantId: string, id: string) {
    // findOne lance ForbiddenException si mauvais tenant et NotFoundException si archivé
    const exercise = await this.findOne(tenantId, id);

    if (exercise.isGlobal) throw new ForbiddenException("FORBIDDEN");

    const [archived] = await this.db.db
      .update(exercises)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(eq(exercises.id, id), eq(exercises.tenantId, tenantId)))
      .returning();

    return archived;
  }
}
