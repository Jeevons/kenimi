import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../database/database.service";
import { AuditService } from "../common/audit/audit.service";
import {
  testSessions,
  testEntries,
  calculationResults,
  trainingZones,
  patients,
  exercises,
  users,
  type UserPreferences,
} from "@kenimi/shared";
import {
  calculateOneRMSingle,
  calculateTrainingZones,
  roundLoad,
} from "@kenimi/shared";
import { and, eq, isNull, or } from "drizzle-orm";
import { CreateSessionDto } from "./dto/create-session.dto";

const FORMULA_VERSION = "nuzzo_2024";
const DEFAULT_ROUNDING_STEP = 0.5 as const;

@Injectable()
export class SessionsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly audit: AuditService,
  ) {}

  async create(
    tenantId: string,
    userId: string,
    dto: CreateSessionDto,
    ip?: string,
    userAgent?: string | null,
  ) {
    // 1. Validation mode (single uniquement pour cette story)
    if (dto.mode !== "single") {
      throw new BadRequestException("UNSUPPORTED_MODE_IN_THIS_STORY");
    }

    // 2. Validation prérequis obligatoires
    if (!dto.amplitudeConfirmed || !dto.tempoConfirmed) {
      throw new BadRequestException("PREREQUISITES_NOT_CONFIRMED");
    }

    // 3. Validation entries (single = exactement 1 entry)
    if (dto.entries.length !== 1) {
      throw new BadRequestException("SINGLE_MODE_REQUIRES_EXACTLY_ONE_ENTRY");
    }

    const [entry] = dto.entries;

    // 4. Vérifier le patient (tenant-scoped, non archivé, non supprimé)
    const [patient] = await this.db.db
      .select()
      .from(patients)
      .where(
        and(
          eq(patients.id, dto.patientId),
          eq(patients.tenantId, tenantId),
          eq(patients.isArchived, false),
          isNull(patients.deletedAt),
        ),
      )
      .limit(1);
    if (!patient) throw new NotFoundException("PATIENT_NOT_FOUND");

    // 5. Vérifier l'exercice (global OU tenant-scoped, actif, non supprimé)
    const [exercise] = await this.db.db
      .select()
      .from(exercises)
      .where(
        and(
          eq(exercises.id, dto.exerciseId),
          eq(exercises.isActive, true),
          isNull(exercises.deletedAt),
          or(eq(exercises.isGlobal, true), eq(exercises.tenantId, tenantId)),
        ),
      )
      .limit(1);
    if (!exercise) throw new NotFoundException("EXERCISE_NOT_FOUND");

    // 6. Récupérer préférences utilisateur (roundingStep)
    const [user] = await this.db.db
      .select({ preferences: users.preferences })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const prefs = (user?.preferences ?? {}) as UserPreferences;
    const VALID_ROUNDING_STEPS = [0.25, 0.5, 1.0, 2.5] as const;
    const rawStep = prefs.roundingStep as number | undefined;
    const roundingStep: 0.25 | 0.5 | 1.0 | 2.5 =
      VALID_ROUNDING_STEPS.includes(rawStep as 0.25 | 0.5 | 1.0 | 2.5)
        ? (rawStep as 0.25 | 0.5 | 1.0 | 2.5)
        : DEFAULT_ROUNDING_STEP;

    // entry est garanti non-undefined car dto.entries.length === 1 a été vérifié
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const safeEntry = entry!;

    // 7. Calcul 1RM côté serveur (source de vérité — le client n'envoie jamais de valeurs calculées)
    const calc = calculateOneRMSingle(safeEntry.load, safeEntry.reps);
    const oneRMRounded = roundLoad(calc.oneRM, roundingStep);
    const zones = calculateTrainingZones(calc.oneRM);

    // 8. Transaction : insertion atomique (testSessions → testEntries → calculationResults → trainingZones)
    const result = await this.db.db.transaction(async (tx) => {
      const sessions = await tx
        .insert(testSessions)
        .values({
          tenantId,
          userId,
          patientId: dto.patientId,
          exerciseId: dto.exerciseId,
          mode: "single",
          sessionDate: dto.sessionDate,
          amplitudeConfirmed: dto.amplitudeConfirmed,
          tempoConfirmed: dto.tempoConfirmed,
          notes: dto.notes ?? null,
          status: "completed",
        })
        .returning();
      const session = sessions[0]!;

      const entries = await tx
        .insert(testEntries)
        .values({
          testSessionId: session.id,
          orderIndex: 1,
          load: safeEntry.load.toString(),
          reps: safeEntry.reps,
          loadType: "light",
          notes: safeEntry.notes ?? null,
        })
        .returning();
      const insertedEntry = entries[0]!;

      const calcResults = await tx
        .insert(calculationResults)
        .values({
          testSessionId: session.id,
          mode: "single",
          oneRM: calc.oneRM.toFixed(2),
          oneRMRounded: oneRMRounded.toFixed(2),
          percentOneRM: calc.percentOneRM.toFixed(2),
          slope: null,
          intercept: null,
          rSquared: null,
          formulaVersion: FORMULA_VERSION,
        })
        .returning();
      const calcResult = calcResults[0]!;

      const insertedZones = await tx
        .insert(trainingZones)
        .values(
          zones.map((z) => ({
            calculationResultId: calcResult.id,
            name: z.name,
            minPercentOneRM: z.minPercent.toFixed(2),
            maxPercentOneRM:
              z.maxPercent !== null ? z.maxPercent.toFixed(2) : null,
            minLoad: z.minLoad.toFixed(2),
            maxLoad: z.maxLoad !== null ? z.maxLoad.toFixed(2) : null,
            reference: z.reference,
          })),
        )
        .returning();

      return {
        session,
        entry: insertedEntry,
        result: calcResult,
        zones: insertedZones,
      };
    });

    // 9. Audit log (hors transaction — pattern identique aux autres modules)
    await this.audit.log({
      tenantId,
      userId,
      action: "CREATE_TEST_SESSION",
      resourceType: "test_session",
      resourceId: result.session.id,
      ipAddress: ip,
      userAgent,
    });

    return result;
  }

  async findOne(tenantId: string, id: string) {
    // Phase 1 : charger la session + le calcResult
    const [session] = await this.db.db
      .select()
      .from(testSessions)
      .where(and(eq(testSessions.id, id), eq(testSessions.tenantId, tenantId)))
      .limit(1);
    if (!session) throw new NotFoundException("SESSION_NOT_FOUND");

    const [calcResult] = await this.db.db
      .select()
      .from(calculationResults)
      .where(eq(calculationResults.testSessionId, id))
      .limit(1);

    // Phase 2 : charger en parallèle (zones dépendent de calcResult.id)
    const [entriesRows, zonesRows, patientRow, exerciseRow] = await Promise.all(
      [
        this.db.db
          .select()
          .from(testEntries)
          .where(eq(testEntries.testSessionId, id)),
        calcResult
          ? this.db.db
              .select()
              .from(trainingZones)
              .where(eq(trainingZones.calculationResultId, calcResult.id))
          : Promise.resolve([]),
        this.db.db
          .select({
            firstName: patients.firstName,
            lastName: patients.lastName,
          })
          .from(patients)
          .where(eq(patients.id, session.patientId))
          .limit(1),
        this.db.db
          .select({ name: exercises.name })
          .from(exercises)
          .where(eq(exercises.id, session.exerciseId))
          .limit(1),
      ],
    );

    return {
      session,
      entries: entriesRows,
      result: calcResult ?? null,
      zones: zonesRows,
      patient: patientRow[0] ?? null,
      exercise: exerciseRow[0] ?? null,
    };
  }
}
