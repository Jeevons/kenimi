import { describe, it, expect, mock } from "bun:test";
import { NotFoundException } from "@nestjs/common";
import { PatientsService } from "./patients.service";

const exerciseId = "11111111-1111-1111-1111-111111111111";
const sessionA = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const sessionB = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

/** Reproduit la chaîne Drizzle : db.select(...).from().innerJoin().where().orderBy() */
function makeSelectChain(rows: unknown[]) {
  const chain = {
    from: () => chain,
    innerJoin: () => chain,
    where: () => chain,
    orderBy: () => Promise.resolve(rows),
  };
  return chain;
}

describe("PatientsService — getExercisesHistory", () => {
  it("propage NotFoundException si findOne échoue (autre tenant / absent)", async () => {
    const select = mock(() => makeSelectChain([]));
    const db = { db: { select } };
    const audit = { log: mock(() => Promise.resolve()) };
    const svc = new PatientsService(db as never, audit as never);

    svc.findOne = mock(() =>
      Promise.reject(new NotFoundException("PATIENT_NOT_FOUND")),
    );

    await expect(
      svc.getExercisesHistory("tenant-1", "550e8400-e29b-41d4-a716-446655440000"),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(select).not.toHaveBeenCalled();
  });

  it("retourne [] si aucune session complétée", async () => {
    const select = mock(() => makeSelectChain([]));
    const db = { db: { select } };
    const audit = { log: mock(() => Promise.resolve()) };
    const svc = new PatientsService(db as never, audit as never);

    svc.findOne = mock(() =>
      Promise.resolve({
        id: "550e8400-e29b-41d4-a716-446655440000",
        firstName: "Jean",
        lastName: "Dupont",
        dateOfBirth: null,
        pathology: null,
        isArchived: false,
        assignedToUserId: null,
        email: null,
        phone: null,
        notes: null,
        gender: null,
        createdAt: new Date(),
        lastSessionDate: null,
        lastSessionExercise: null,
        totalSessions: 0,
      }),
    );

    const out = await svc.getExercisesHistory(
      "tenant-1",
      "550e8400-e29b-41d4-a716-446655440000",
    );
    expect(out).toEqual([]);
  });

  it("groupe par exercice, trie DESC, variations vs session chronologique précédente", async () => {
    const rows = [
      {
        sessionId: sessionA,
        exerciseId,
        exerciseName: "Squat",
        sessionDate: "2024-01-10",
        mode: "single" as const,
        oneRM: "80.00",
        oneRMRounded: "80.00",
        createdAt: new Date("2024-01-10T10:00:00Z"),
      },
      {
        sessionId: sessionB,
        exerciseId,
        exerciseName: "Squat",
        sessionDate: "2024-02-10",
        mode: "multiple" as const,
        oneRM: "90.00",
        oneRMRounded: "90.00",
        createdAt: new Date("2024-02-10T10:00:00Z"),
      },
    ];

    const select = mock(() => makeSelectChain(rows));
    const db = { db: { select } };
    const audit = { log: mock(() => Promise.resolve()) };
    const svc = new PatientsService(db as never, audit as never);

    svc.findOne = mock(() =>
      Promise.resolve({
        id: "p1",
        firstName: "Jean",
        lastName: "Dupont",
        dateOfBirth: null,
        pathology: null,
        isArchived: false,
        assignedToUserId: null,
        email: null,
        phone: null,
        notes: null,
        gender: null,
        createdAt: new Date(),
        lastSessionDate: null,
        lastSessionExercise: null,
        totalSessions: 2,
      }),
    );

    const out = await svc.getExercisesHistory("tenant-1", "p1");
    expect(out).toHaveLength(1);
    expect(out[0]!.exerciseName).toBe("Squat");
    expect(out[0]!.sessionCount).toBe(2);
    const sessions = out[0]!.sessions;
    expect(sessions[0]!.sessionId).toBe(sessionB);
    expect(sessions[0]!.variationKg).toBe(10);
    expect(sessions[0]!.variationPct).toBe(12.5);
    expect(sessions[1]!.sessionId).toBe(sessionA);
    expect(sessions[1]!.variationKg).toBeNull();
    expect(sessions[1]!.variationPct).toBeNull();
  });

  it("variationPct null si 1RM précédent est 0", async () => {
    const rows = [
      {
        sessionId: sessionA,
        exerciseId,
        exerciseName: "X",
        sessionDate: "2024-01-01",
        mode: "single" as const,
        oneRM: "0.00",
        oneRMRounded: "0.00",
        createdAt: new Date(),
      },
      {
        sessionId: sessionB,
        exerciseId,
        exerciseName: "X",
        sessionDate: "2024-01-02",
        mode: "single" as const,
        oneRM: "5.00",
        oneRMRounded: "5.00",
        createdAt: new Date(),
      },
    ];
    const select = mock(() => makeSelectChain(rows));
    const db = { db: { select } };
    const svc = new PatientsService(db as never, { log: mock() } as never);
    svc.findOne = mock(() =>
      Promise.resolve({
        id: "p1",
        firstName: "A",
        lastName: "B",
        dateOfBirth: null,
        pathology: null,
        isArchived: false,
        assignedToUserId: null,
        email: null,
        phone: null,
        notes: null,
        gender: null,
        createdAt: new Date(),
        lastSessionDate: null,
        lastSessionExercise: null,
        totalSessions: 2,
      }),
    );

    const out = await svc.getExercisesHistory("t1", "p1");
    expect(out[0]!.sessions[0]!.variationKg).toBe(5);
    expect(out[0]!.sessions[0]!.variationPct).toBeNull();
  });
});
