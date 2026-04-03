import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../common/audit/audit.service";
import { DatabaseService } from "../database/database.service";
import {
  calculationResults,
  exercises,
  patients,
  testSessions,
  users,
} from "@kenimi/shared";
import { and, asc, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { CreatePatientDto } from "./dto/create-patient.dto";
import {
  ListPatientsQueryDto,
  resolveListLimit,
} from "./dto/list-patients-query.dto";
import { UpdatePatientDto } from "./dto/update-patient.dto";

export interface PatientListItem {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  pathology: string | null;
  isArchived: boolean;
  assignedToUserId: string | null;
  lastSessionDate: string | null;
  lastSessionExercise: string | null;
  totalSessions: number;
}

export interface PatientDetail extends PatientListItem {
  email: string | null;
  phone: string | null;
  notes: string | null;
  gender: "male" | "female" | "other" | "not_specified" | null;
  createdAt: Date;
}

export interface ExerciseSessionRow {
  sessionId: string;
  sessionDate: string;
  mode: "single" | "multiple";
  oneRM: string;
  oneRMRounded: string;
  variationKg: number | null;
  variationPct: number | null;
}

export interface ExerciseHistoryGroup {
  exerciseId: string;
  exerciseName: string;
  sessionCount: number;
  sessions: ExerciseSessionRow[];
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "23505"
  );
}

/**
 * Dans un `sql\`...\`` imbriqué, `${patients.id}` est mal rendu (ex. `WHERE … = "id"`),
 * ce qui casse la sous-requête corrélée. On qualifie explicitement la table externe.
 */
const patientsIdOuterRef = sql.raw('"patients"."id"');

@Injectable()
export class PatientsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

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

  async create(
    tenantId: string,
    betterAuthUserId: string,
    dto: CreatePatientDto,
  ) {
    const createdByUserId = await this.resolveAppUserId(
      betterAuthUserId,
      tenantId,
    );

    const insertValues: typeof patients.$inferInsert = {
      tenantId,
      createdByUserId,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
    };

    if (dto.dateOfBirth !== undefined)
      insertValues.dateOfBirth = dto.dateOfBirth;
    if (dto.gender !== undefined) insertValues.gender = dto.gender;
    if (dto.email !== undefined)
      insertValues.email = dto.email.toLowerCase().trim();
    if (dto.phone !== undefined) insertValues.phone = dto.phone.trim();
    if (dto.pathology !== undefined) insertValues.pathology = dto.pathology;
    if (dto.notes !== undefined) insertValues.notes = dto.notes;
    if (dto.assignedToUserId !== undefined)
      insertValues.assignedToUserId = dto.assignedToUserId;

    try {
      const [row] = await this.db.db
        .insert(patients)
        .values(insertValues)
        .returning({ id: patients.id });
      if (!row) throw new NotFoundException("CREATE_FAILED");
      return row;
    } catch (e: unknown) {
      if (isUniqueViolation(e)) {
        throw new ConflictException("PATIENT_EMAIL_DUPLICATE");
      }
      throw e;
    }
  }

  private buildWhere(tenantId: string, query: ListPatientsQueryDto) {
    const conditions = [
      eq(patients.tenantId, tenantId),
      isNull(patients.deletedAt),
    ];

    const archive = query.archive ?? "active";
    if (archive === "active") conditions.push(eq(patients.isArchived, false));
    else if (archive === "archived")
      conditions.push(eq(patients.isArchived, true));

    if (query.assignedToUserId) {
      conditions.push(eq(patients.assignedToUserId, query.assignedToUserId));
    }

    const search = query.search?.trim();
    if (search) {
      const pattern = `%${search}%`;
      const searchClause = or(
        ilike(patients.firstName, pattern),
        ilike(patients.lastName, pattern),
        ilike(patients.pathology, pattern),
      );
      if (searchClause) conditions.push(searchClause);
    }

    return and(...conditions);
  }

  async list(tenantId: string, query: ListPatientsQueryDto) {
    const limit = resolveListLimit(query);
    const page = query.page ?? 1;
    const offset = (page - 1) * limit;
    const whereClause = this.buildWhere(tenantId, query);

    const sortOrder = query.sortOrder ?? "asc";
    const orderLast =
      sortOrder === "asc" ? asc(patients.lastName) : desc(patients.lastName);
    const orderFirst =
      sortOrder === "asc" ? asc(patients.firstName) : desc(patients.firstName);

    const [countRow] = await this.db.db
      .select({ total: sql<number>`count(*)::int` })
      .from(patients)
      .where(whereClause);

    const total = countRow?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const rows = await this.db.db
      .select({
        id: patients.id,
        firstName: patients.firstName,
        lastName: patients.lastName,
        dateOfBirth: patients.dateOfBirth,
        pathology: patients.pathology,
        isArchived: patients.isArchived,
        assignedToUserId: patients.assignedToUserId,
        lastSessionDate: sql<string | null>`(
          SELECT ts.session_date::text
          FROM test_sessions ts
          WHERE ts.patient_id = ${patientsIdOuterRef}
            AND ts.tenant_id = ${tenantId}
          ORDER BY ts.session_date DESC, ts.created_at DESC
          LIMIT 1
        )`,
        lastSessionExercise: sql<string | null>`(
          SELECT e.name
          FROM test_sessions ts
          JOIN exercises e ON e.id = ts.exercise_id
          WHERE ts.patient_id = ${patientsIdOuterRef}
            AND ts.tenant_id = ${tenantId}
          ORDER BY ts.session_date DESC, ts.created_at DESC
          LIMIT 1
        )`,
        totalSessions: sql<number>`(
          SELECT count(*)::int
          FROM test_sessions ts
          WHERE ts.patient_id = ${patientsIdOuterRef}
            AND ts.tenant_id = ${tenantId}
        )`,
      })
      .from(patients)
      .where(whereClause)
      .orderBy(orderLast, orderFirst)
      .limit(limit)
      .offset(offset);

    const data: PatientListItem[] = rows.map((r) => ({
      id: r.id,
      firstName: r.firstName,
      lastName: r.lastName,
      dateOfBirth: r.dateOfBirth,
      pathology: r.pathology,
      isArchived: r.isArchived,
      assignedToUserId: r.assignedToUserId,
      lastSessionDate: r.lastSessionDate,
      lastSessionExercise: r.lastSessionExercise,
      totalSessions: r.totalSessions ?? 0,
    }));

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async findOne(tenantId: string, id: string): Promise<PatientDetail> {
    const [row] = await this.db.db
      .select({
        id: patients.id,
        firstName: patients.firstName,
        lastName: patients.lastName,
        dateOfBirth: patients.dateOfBirth,
        pathology: patients.pathology,
        isArchived: patients.isArchived,
        assignedToUserId: patients.assignedToUserId,
        email: patients.email,
        phone: patients.phone,
        notes: patients.notes,
        gender: patients.gender,
        createdAt: patients.createdAt,
        lastSessionDate: sql<string | null>`(
          SELECT ts.session_date::text
          FROM test_sessions ts
          WHERE ts.patient_id = ${patientsIdOuterRef}
            AND ts.tenant_id = ${tenantId}
          ORDER BY ts.session_date DESC, ts.created_at DESC
          LIMIT 1
        )`,
        lastSessionExercise: sql<string | null>`(
          SELECT e.name
          FROM test_sessions ts
          JOIN exercises e ON e.id = ts.exercise_id
          WHERE ts.patient_id = ${patientsIdOuterRef}
            AND ts.tenant_id = ${tenantId}
          ORDER BY ts.session_date DESC, ts.created_at DESC
          LIMIT 1
        )`,
        totalSessions: sql<number>`(
          SELECT count(*)::int
          FROM test_sessions ts
          WHERE ts.patient_id = ${patientsIdOuterRef}
            AND ts.tenant_id = ${tenantId}
        )`,
      })
      .from(patients)
      .where(
        and(
          eq(patients.id, id),
          eq(patients.tenantId, tenantId),
          isNull(patients.deletedAt),
        ),
      )
      .limit(1);

    if (!row) throw new NotFoundException("PATIENT_NOT_FOUND");

    return {
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      dateOfBirth: row.dateOfBirth,
      pathology: row.pathology,
      isArchived: row.isArchived,
      assignedToUserId: row.assignedToUserId,
      email: row.email,
      phone: row.phone,
      notes: row.notes,
      gender: row.gender,
      createdAt: row.createdAt,
      lastSessionDate: row.lastSessionDate,
      lastSessionExercise: row.lastSessionExercise,
      totalSessions: row.totalSessions ?? 0,
    };
  }

  async update(
    tenantId: string,
    betterAuthUserId: string,
    id: string,
    dto: UpdatePatientDto,
  ): Promise<PatientDetail> {
    const appUserId = await this.resolveAppUserId(betterAuthUserId, tenantId);

    const patch: Partial<typeof patients.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (dto.firstName !== undefined) patch.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) patch.lastName = dto.lastName.trim();
    if (dto.dateOfBirth !== undefined) patch.dateOfBirth = dto.dateOfBirth;
    if (dto.gender !== undefined) patch.gender = dto.gender;
    if (dto.email !== undefined)
      patch.email = dto.email === null ? null : dto.email.toLowerCase().trim();
    if (dto.phone !== undefined)
      patch.phone = dto.phone === null ? null : dto.phone.trim();
    if (dto.pathology !== undefined) patch.pathology = dto.pathology;
    if (dto.notes !== undefined) patch.notes = dto.notes;
    if (dto.assignedToUserId !== undefined)
      patch.assignedToUserId = dto.assignedToUserId;

    try {
      await this.db.db.transaction(async (tx) => {
        const result = await tx
          .update(patients)
          .set(patch)
          .where(
            and(
              eq(patients.id, id),
              eq(patients.tenantId, tenantId),
              isNull(patients.deletedAt),
            ),
          )
          .returning({ id: patients.id });

        if (result.length === 0)
          throw new NotFoundException("PATIENT_NOT_FOUND");

        await this.audit.log(
          {
            tenantId,
            userId: appUserId,
            action: "patient.updated",
            resourceType: "patient",
            resourceId: id,
          },
          tx,
        );
      });
    } catch (e: unknown) {
      if (e instanceof NotFoundException) throw e;
      if (isUniqueViolation(e)) {
        throw new ConflictException("PATIENT_EMAIL_DUPLICATE");
      }
      throw e;
    }

    return this.findOne(tenantId, id);
  }

  async getExercisesHistory(
    tenantId: string,
    patientId: string,
  ): Promise<ExerciseHistoryGroup[]> {
    await this.findOne(tenantId, patientId);

    const rows = await this.db.db
      .select({
        sessionId: testSessions.id,
        exerciseId: testSessions.exerciseId,
        exerciseName: exercises.name,
        sessionDate: testSessions.sessionDate,
        mode: testSessions.mode,
        oneRM: calculationResults.oneRM,
        oneRMRounded: calculationResults.oneRMRounded,
        createdAt: testSessions.createdAt,
      })
      .from(testSessions)
      .innerJoin(exercises, eq(testSessions.exerciseId, exercises.id))
      .innerJoin(
        calculationResults,
        eq(calculationResults.testSessionId, testSessions.id),
      )
      .where(
        and(
          eq(testSessions.patientId, patientId),
          eq(testSessions.tenantId, tenantId),
          eq(testSessions.status, "completed"),
        ),
      )
      .orderBy(
        testSessions.exerciseId,
        asc(testSessions.sessionDate),
        asc(testSessions.createdAt),
      );

    const exerciseMap = new Map<
      string,
      { name: string; rows: typeof rows }
    >();
    for (const row of rows) {
      if (!exerciseMap.has(row.exerciseId)) {
        exerciseMap.set(row.exerciseId, { name: row.exerciseName, rows: [] });
      }
      exerciseMap.get(row.exerciseId)!.rows.push(row);
    }

    const result: ExerciseHistoryGroup[] = [];
    for (const [exerciseId, group] of exerciseMap) {
      const sessionRows: ExerciseSessionRow[] = group.rows.map((row, index) => {
        let variationKg: number | null = null;
        let variationPct: number | null = null;
        if (index > 0) {
          const currentOneRM = parseFloat(row.oneRM);
          const prevOneRM = parseFloat(group.rows[index - 1]!.oneRM);
          variationKg = Math.round((currentOneRM - prevOneRM) * 100) / 100;
          variationPct =
            prevOneRM !== 0
              ? Math.round(((variationKg / prevOneRM) * 100) * 10) / 10
              : null;
        }
        return {
          sessionId: row.sessionId,
          sessionDate:
            typeof row.sessionDate === "string"
              ? row.sessionDate
              : String(row.sessionDate),
          mode: row.mode,
          oneRM: row.oneRM,
          oneRMRounded: row.oneRMRounded,
          variationKg,
          variationPct,
        };
      });

      result.push({
        exerciseId,
        exerciseName: group.name,
        sessionCount: sessionRows.length,
        sessions: sessionRows.reverse(),
      });
    }

    result.sort((a, b) => {
      const aDate = a.sessions[0]?.sessionDate ?? "";
      const bDate = b.sessions[0]?.sessionDate ?? "";
      return bDate.localeCompare(aDate);
    });

    return result;
  }

  async archive(
    tenantId: string,
    betterAuthUserId: string,
    id: string,
    meta: { ipAddress?: string; userAgent?: string | string[] },
  ): Promise<PatientDetail> {
    const appUserId = await this.resolveAppUserId(betterAuthUserId, tenantId);

    const rawUa = meta.userAgent;
    const userAgent =
      typeof rawUa === "string"
        ? rawUa
        : Array.isArray(rawUa)
          ? rawUa[0]
          : undefined;

    await this.db.db.transaction(async (tx) => {
      const result = await tx
        .update(patients)
        .set({ isArchived: true, updatedAt: new Date() })
        .where(
          and(
            eq(patients.id, id),
            eq(patients.tenantId, tenantId),
            isNull(patients.deletedAt),
            eq(patients.isArchived, false),
          ),
        )
        .returning({ id: patients.id });

      if (result.length === 0) throw new NotFoundException("PATIENT_NOT_FOUND");

      await this.audit.log(
        {
          tenantId,
          userId: appUserId,
          action: "patient.archived",
          resourceType: "patient",
          resourceId: id,
          ipAddress: meta.ipAddress,
          userAgent: userAgent ?? null,
        },
        tx,
      );
    });

    return this.findOne(tenantId, id);
  }
}
