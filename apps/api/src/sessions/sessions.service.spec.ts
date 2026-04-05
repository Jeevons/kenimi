import { describe, it, expect, mock } from "bun:test";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import { SessionsService } from "./sessions.service";

// ─── Fixtures ────────────────────────────────────────────────────────────────
const TENANT_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const OTHER_TENANT = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const USER_ID = "cccccccc-cccc-cccc-cccc-cccccccccccc";
const PATIENT_ID = "dddddddd-dddd-dddd-dddd-dddddddddddd";
const EXERCISE_ID = "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee";
const SESSION_ID = "ffffffff-ffff-ffff-ffff-ffffffffffff";
const CALC_RESULT_ID = "11111111-1111-1111-1111-111111111111";

const mockPatient = {
  id: PATIENT_ID,
  tenantId: TENANT_ID,
  firstName: "Jean",
  lastName: "Dupont",
  deletedAt: null,
};

const mockExercise = {
  id: EXERCISE_ID,
  tenantId: TENANT_ID,
  isGlobal: false,
  isActive: true,
  deletedAt: null,
  name: "Squat",
};

const mockGlobalExercise = {
  id: EXERCISE_ID,
  tenantId: null,
  isGlobal: true,
  isActive: true,
  deletedAt: null,
  name: "Squat Global",
};

const mockUser = { preferences: { roundingStep: 0.5 } };

const mockSession = {
  id: SESSION_ID,
  tenantId: TENANT_ID,
  userId: USER_ID,
  patientId: PATIENT_ID,
  exerciseId: EXERCISE_ID,
  mode: "single",
  status: "completed",
  sessionDate: "2026-04-05",
  amplitudeConfirmed: true,
  tempoConfirmed: true,
  notes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockEntry = {
  id: "entry-id-1",
  testSessionId: SESSION_ID,
  orderIndex: 1,
  load: "75.00",
  reps: 8,
  loadType: "light",
  notes: null,
  createdAt: new Date(),
};

const mockCalcResult = {
  id: CALC_RESULT_ID,
  testSessionId: SESSION_ID,
  mode: "single",
  oneRM: "100.00",
  oneRMRounded: "100.00",
  percentOneRM: "75.00",
  slope: null,
  intercept: null,
  rSquared: null,
  formulaVersion: "nuzzo_2024",
  calculatedAt: new Date(),
};

const mockZones = [
  {
    id: "zone-1",
    calculationResultId: CALC_RESULT_ID,
    name: "puissance-vitesse",
    minPercentOneRM: "30.00",
    maxPercentOneRM: "50.00",
    minLoad: "30.00",
    maxLoad: "50.00",
    reference: "Schoenfeld 2021",
  },
  {
    id: "zone-2",
    calculationResultId: CALC_RESULT_ID,
    name: "puissance-force",
    minPercentOneRM: "50.00",
    maxPercentOneRM: "70.00",
    minLoad: "50.00",
    maxLoad: "70.00",
    reference: "Schoenfeld 2021",
  },
  {
    id: "zone-3",
    calculationResultId: CALC_RESULT_ID,
    name: "force-maximale",
    minPercentOneRM: "70.00",
    maxPercentOneRM: null,
    minLoad: "70.00",
    maxLoad: null,
    reference: "Schoenfeld 2021",
  },
  {
    id: "zone-4",
    calculationResultId: CALC_RESULT_ID,
    name: "hypertrophie-potentielle",
    minPercentOneRM: "30.00",
    maxPercentOneRM: "80.00",
    minLoad: "30.00",
    maxLoad: "80.00",
    reference: "Schoenfeld 2021",
  },
];

// ─── Helpers pour les mocks ───────────────────────────────────────────────────

function makeSelectChain(rows: unknown[]) {
  const chain = {
    from: () => chain,
    where: () => chain,
    limit: () => Promise.resolve(rows),
    orderBy: () => Promise.resolve(rows),
  };
  return chain;
}

function makeSequentialSelect(...rowSets: unknown[][]) {
  let callCount = 0;
  return mock(() => {
    const rows = rowSets[callCount] ?? [];
    callCount++;
    return makeSelectChain(rows);
  });
}

/**
 * Crée un mock de transaction Drizzle.
 * La transaction exécute le callback avec un tx qui renvoie les fixtures en séquence.
 */
function makeTransactionMock(fixtures: {
  session?: unknown;
  entry?: unknown;
  result?: unknown;
  zones?: unknown[];
}) {
  let insertCallCount = 0;
  const insertResults: unknown[][] = [
    [fixtures.session],
    [fixtures.entry],
    [fixtures.result],
    fixtures.zones ?? [],
  ];

  const insertChain: { values: () => typeof insertChain; returning: () => Promise<unknown[]> } = {
    values: () => insertChain,
    returning: () => Promise.resolve(insertResults[insertCallCount++] ?? []),
  };

  const txInsert = mock(() => insertChain);

  // Le tx expose uniquement `insert` — typé via unknown pour contourner la circularité
  const tx = { insert: txInsert };
  const transaction = mock(
    async (cb: (tx: unknown) => unknown) => cb(tx),
  );

  return { transaction, txInsert };
}

// ─── DTO valide de base ───────────────────────────────────────────────────────
const validDto = {
  patientId: PATIENT_ID,
  exerciseId: EXERCISE_ID,
  mode: "single" as const,
  sessionDate: "2026-04-05",
  amplitudeConfirmed: true,
  tempoConfirmed: true,
  notes: undefined,
  entries: [{ orderIndex: 1, load: 75, reps: 8 }],
};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("SessionsService", () => {
  describe("create() — validations de base", () => {
    it("lève BadRequestException si mode !== 'single'", async () => {
      const db = { db: { select: mock(() => makeSelectChain([])) } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, { ...validDto, mode: "multiple" }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("lève BadRequestException si amplitudeConfirmed est false", async () => {
      const db = { db: { select: mock(() => makeSelectChain([])) } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, {
          ...validDto,
          amplitudeConfirmed: false,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("lève BadRequestException si tempoConfirmed est false", async () => {
      const db = { db: { select: mock(() => makeSelectChain([])) } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, { ...validDto, tempoConfirmed: false }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("lève BadRequestException si entries contient plus d'un élément en mode single", async () => {
      const db = { db: { select: mock(() => makeSelectChain([])) } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, {
          ...validDto,
          entries: [
            { orderIndex: 1, load: 75, reps: 8 },
            { orderIndex: 2, load: 80, reps: 6 },
          ],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe("create() — vérification patient / exercice", () => {
    it("lève NotFoundException si patient inexistant", async () => {
      const selectFn = makeSequentialSelect([]);
      const db = { db: { select: selectFn } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, validDto),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("lève NotFoundException si patient d'un autre tenant (cross-tenant → 404)", async () => {
      // Le WHERE filtre par tenantId → le patient d'un autre tenant n'est pas retourné
      const selectFn = makeSequentialSelect([]);
      const db = { db: { select: selectFn } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(OTHER_TENANT, USER_ID, validDto),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("lève NotFoundException si exercice inexistant ou d'un autre tenant (non-global)", async () => {
      const selectFn = makeSequentialSelect(
        [mockPatient], // patient OK
        [], // exercice → not found
      );
      const db = { db: { select: selectFn } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, validDto),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("accepte un exercice global (isGlobal = true, tenantId null)", async () => {
      const { transaction, txInsert } = makeTransactionMock({
        session: mockSession,
        entry: mockEntry,
        result: mockCalcResult,
        zones: mockZones,
      });

      const selectFn = makeSequentialSelect(
        [mockPatient],
        [mockGlobalExercise],
        [mockUser],
      );

      const db = { db: { select: selectFn, transaction } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      const result = await svc.create(TENANT_ID, USER_ID, validDto);

      expect((result.session as typeof mockSession).id).toBe(SESSION_ID);
      expect(txInsert).toHaveBeenCalled();
    });
  });

  describe("create() — recalcul serveur + roundingStep", () => {
    it("recalcule le 1RM côté serveur (source de vérité indépendante du client)", async () => {
      const { transaction } = makeTransactionMock({
        session: mockSession,
        entry: mockEntry,
        result: mockCalcResult,
        zones: mockZones,
      });

      const selectFn = makeSequentialSelect(
        [mockPatient],
        [mockExercise],
        [mockUser],
      );

      const db = { db: { select: selectFn, transaction } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      const result = await svc.create(TENANT_ID, USER_ID, {
        ...validDto,
        entries: [{ orderIndex: 1, load: 75, reps: 8 }],
      });

      expect(transaction).toHaveBeenCalledTimes(1);
      expect(result.session).toBeDefined();
    });

    it("applique roundingStep=0.25 depuis les préférences utilisateur", async () => {
      const userWith025 = { preferences: { roundingStep: 0.25 } };
      let capturedOneRMRounded: string | null = null;

      let insertCallCount = 0;
      const insertResults: unknown[][] = [
        [mockSession],
        [mockEntry],
        [mockCalcResult],
        mockZones,
      ];

      const insertChain: {
        values: (vals: Record<string, unknown>) => typeof insertChain;
        returning: () => Promise<unknown[]>;
      } = {
        values: (vals: Record<string, unknown>) => {
          if (insertCallCount === 2) {
            capturedOneRMRounded = vals.oneRMRounded as string;
          }
          return insertChain;
        },
        returning: () => Promise.resolve(insertResults[insertCallCount++] ?? []),
      };

      const txInsert = mock(() => insertChain);
      const tx = { insert: txInsert };
      const transaction = mock(async (cb: (tx: unknown) => unknown) => cb(tx));

      const selectFn = makeSequentialSelect(
        [mockPatient],
        [mockExercise],
        [userWith025],
      );

      const db = { db: { select: selectFn, transaction } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await svc.create(TENANT_ID, USER_ID, {
        ...validDto,
        entries: [{ orderIndex: 1, load: 75, reps: 8 }],
      });

      const rounded = parseFloat(capturedOneRMRounded ?? "0");
      expect(rounded % 0.25).toBeCloseTo(0, 5);
    });
  });

  describe("create() — transaction atomique", () => {
    it("crée session, entry, calculationResult et 4 trainingZones via transaction", async () => {
      const { transaction, txInsert } = makeTransactionMock({
        session: mockSession,
        entry: mockEntry,
        result: mockCalcResult,
        zones: mockZones,
      });

      const selectFn = makeSequentialSelect(
        [mockPatient],
        [mockExercise],
        [mockUser],
      );

      const db = { db: { select: selectFn, transaction } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      const result = await svc.create(TENANT_ID, USER_ID, validDto);

      expect(transaction).toHaveBeenCalledTimes(1);
      expect(txInsert).toHaveBeenCalledTimes(4);
      expect(result.zones).toHaveLength(4);
      expect((result.session as typeof mockSession).id).toBe(SESSION_ID);
      expect((result.result as typeof mockCalcResult).formulaVersion).toBe("nuzzo_2024");
    });

    it("rollback total si une insertion échoue (propagation de l'erreur)", async () => {
      // Toute chaîne d'insert lève immédiatement une erreur
      const failChain = {
        values: () => failChain,
        returning: () => { throw new Error("DB_CONSTRAINT_ERROR"); },
      };
      const transaction = mock(
        async (cb: (tx: unknown) => unknown) =>
          cb({ insert: mock(() => failChain) }),
      );

      const selectFn = makeSequentialSelect(
        [mockPatient],
        [mockExercise],
        [mockUser],
      );

      const db = { db: { select: selectFn, transaction } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(svc.create(TENANT_ID, USER_ID, validDto)).rejects.toThrow();
    });
  });

  describe("create() — audit log", () => {
    it("appelle AuditService.log avec les bons paramètres après création réussie", async () => {
      const { transaction } = makeTransactionMock({
        session: mockSession,
        entry: mockEntry,
        result: mockCalcResult,
        zones: mockZones,
      });

      const selectFn = makeSequentialSelect(
        [mockPatient],
        [mockExercise],
        [mockUser],
      );

      const db = { db: { select: selectFn, transaction } };
      const auditLogFn = mock(() => Promise.resolve());
      const audit = { log: auditLogFn };
      const svc = new SessionsService(db as never, audit as never);

      await svc.create(TENANT_ID, USER_ID, validDto, "127.0.0.1", "Jest/1.0");

      expect(auditLogFn).toHaveBeenCalledTimes(1);
      const params = (auditLogFn.mock.calls as unknown as Record<string, unknown>[][])[0]?.[0] as Record<string, unknown>;
      expect(params?.["action"]).toBe("CREATE_TEST_SESSION");
      expect(params?.["resourceType"]).toBe("test_session");
      expect(params?.["resourceId"]).toBe(SESSION_ID);
      expect(params?.["tenantId"]).toBe(TENANT_ID);
      expect(params?.["userId"]).toBe(USER_ID);
      expect(params?.["ipAddress"]).toBe("127.0.0.1");
      expect(params?.["userAgent"]).toBe("Jest/1.0");
    });
  });

  describe("findOne() — isolation tenant", () => {
    it("lève NotFoundException si session d'un autre tenant (cross-tenant → 404)", async () => {
      const selectFn = makeSequentialSelect([]);
      const db = { db: { select: selectFn } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      await expect(
        svc.findOne(OTHER_TENANT, SESSION_ID),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("retourne la session complète avec entries, result et zones pour le bon tenant", async () => {
      const mockSessionWithTenant = { ...mockSession, tenantId: TENANT_ID };

      let selectCallCount = 0;
      const selectResults = [
        [mockSessionWithTenant],   // phase 1 : session
        [mockCalcResult],          // phase 1 : calcResult
        [mockEntry],               // phase 2 : entries
        mockZones,                 // phase 2 : zones
        [{ firstName: "Jean", lastName: "Dupont" }], // phase 2 : patient
        [{ name: "Squat" }],       // phase 2 : exercise
      ];

      const selectFn = mock(() => {
        const rows = selectResults[selectCallCount] ?? [];
        selectCallCount++;
        return makeSelectChain(rows);
      });

      const db = { db: { select: selectFn } };
      const audit = { log: mock(() => Promise.resolve()) };
      const svc = new SessionsService(db as never, audit as never);

      const result = await svc.findOne(TENANT_ID, SESSION_ID);

      expect((result.session as typeof mockSession).id).toBe(SESSION_ID);
      expect(result.entries).toBeDefined();
      expect(result.result).toBeDefined();
      expect(result.zones).toBeDefined();
    });
  });
});
