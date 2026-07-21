import { describe, it, expect, mock } from "bun:test";
import {
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { ExercisesService } from "./exercises.service";

const TENANT_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const OTHER_TENANT = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const USER_ID = "cccccccc-cccc-cccc-cccc-cccccccccccc";
const EXERCISE_ID = "dddddddd-dddd-dddd-dddd-dddddddddddd";
const GLOBAL_EXERCISE_ID = "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee";

const globalExercise = {
  id: GLOBAL_EXERCISE_ID,
  tenantId: null,
  createdByUserId: null,
  name: "Squat",
  description: null,
  muscleGroups: "Quadriceps",
  category: "lower_body",
  isGlobal: true,
  isActive: true,
  imageUrl: null,
  videoUrl: null,
  sortOrder: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};

const customExercise = {
  id: EXERCISE_ID,
  tenantId: TENANT_ID,
  createdByUserId: USER_ID,
  name: "Curl biceps",
  description: null,
  muscleGroups: "Biceps",
  category: "upper_body",
  isGlobal: false,
  isActive: true,
  imageUrl: null,
  videoUrl: null,
  sortOrder: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};

/** Crée une chaîne Drizzle select : select().from().where().orderBy() */
function makeSelectChain(rows: unknown[]) {
  const chain = {
    from: () => chain,
    where: () => chain,
    orderBy: () => Promise.resolve(rows),
    limit: () => Promise.resolve(rows),
  };
  return { select: mock(() => chain) };
}

/** Crée une chaîne Drizzle select avec colonnes spécifiques */
function makeSelectColsChain(rows: unknown[]) {
  const chain = {
    from: () => chain,
    where: () => chain,
    orderBy: () => Promise.resolve(rows),
    limit: () => Promise.resolve(rows),
  };
  return mock(() => chain);
}

describe("ExercisesService", () => {
  describe("list()", () => {
    it("retourne les exercices globaux actifs et les exercices du tenant actifs", async () => {
      const selectChain = {
        from: () => selectChain,
        where: () => selectChain,
        orderBy: () => Promise.resolve([globalExercise]),
        limit: () => Promise.resolve([globalExercise]),
      };
      const selectChainCustom = {
        from: () => selectChainCustom,
        where: () => selectChainCustom,
        orderBy: () => Promise.resolve([customExercise]),
        limit: () => Promise.resolve([customExercise]),
      };

      let callCount = 0;
      const selectFn = mock(() => {
        callCount++;
        return callCount === 1 ? selectChain : selectChainCustom;
      });

      const db = { db: { select: selectFn } };
      const svc = new ExercisesService(db as never);

      const result = await svc.list(TENANT_ID);

      expect(result).toHaveProperty("globals");
      expect(result).toHaveProperty("custom");
      expect(selectFn).toHaveBeenCalledTimes(2);
    });

    it("structure retournée contient deux tableaux séparés", async () => {
      const emptyChain = {
        from: () => emptyChain,
        where: () => emptyChain,
        orderBy: () => Promise.resolve([]),
        limit: () => Promise.resolve([]),
      };

      const selectFn = mock(() => emptyChain);
      const db = { db: { select: selectFn } };
      const svc = new ExercisesService(db as never);

      const result = await svc.list(TENANT_ID);

      expect(Array.isArray(result.globals)).toBe(true);
      expect(Array.isArray(result.custom)).toBe(true);
    });
  });

  describe("findOne()", () => {
    it("retourne l'exercice si global (accessible à tous les tenants)", async () => {
      const chain = {
        from: () => chain,
        where: () => chain,
        orderBy: () => Promise.resolve([globalExercise]),
        limit: () => Promise.resolve([globalExercise]),
      };
      const db = { db: { select: mock(() => chain) } };
      const svc = new ExercisesService(db as never);

      const result = await svc.findOne(TENANT_ID, GLOBAL_EXERCISE_ID);

      expect(result.id).toBe(GLOBAL_EXERCISE_ID);
      expect(result.isGlobal).toBe(true);
    });

    it("retourne l'exercice si personnalisé et tenantId correspond", async () => {
      const chain = {
        from: () => chain,
        where: () => chain,
        orderBy: () => Promise.resolve([customExercise]),
        limit: () => Promise.resolve([customExercise]),
      };
      const db = { db: { select: mock(() => chain) } };
      const svc = new ExercisesService(db as never);

      const result = await svc.findOne(TENANT_ID, EXERCISE_ID);

      expect(result.id).toBe(EXERCISE_ID);
    });

    it("lève NotFoundException si l'exercice n'existe pas", async () => {
      const chain = {
        from: () => chain,
        where: () => chain,
        orderBy: () => Promise.resolve([]),
        limit: () => Promise.resolve([]),
      };
      const db = { db: { select: mock(() => chain) } };
      const svc = new ExercisesService(db as never);

      await expect(
        svc.findOne(TENANT_ID, "00000000-0000-0000-0000-000000000000"),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("lève ForbiddenException si exercice appartient à un autre tenant", async () => {
      const otherTenantExercise = { ...customExercise, tenantId: OTHER_TENANT };
      const chain = {
        from: () => chain,
        where: () => chain,
        orderBy: () => Promise.resolve([otherTenantExercise]),
        limit: () => Promise.resolve([otherTenantExercise]),
      };
      const db = { db: { select: mock(() => chain) } };
      const svc = new ExercisesService(db as never);

      await expect(svc.findOne(TENANT_ID, EXERCISE_ID)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe("create()", () => {
    it("crée un exercice avec tenantId, isGlobal=false, isActive=true", async () => {
      const createdExercise = {
        ...customExercise,
        name: "Nouveau exercice",
      };

      const noConflictChain = {
        from: () => noConflictChain,
        where: () => noConflictChain,
        orderBy: () => Promise.resolve([]),
        limit: () => Promise.resolve([]),
      };

      // Mock resolveAppUserId : retourne l'ID applicatif de l'utilisateur
      const userChain = {
        from: () => userChain,
        where: () => userChain,
        orderBy: () => Promise.resolve([{ id: USER_ID }]),
        limit: () => Promise.resolve([{ id: USER_ID }]),
      };

      const insertChain = {
        values: () => insertChain,
        returning: () => Promise.resolve([createdExercise]),
      };

      let selectCallCount = 0;
      const selectFn = mock(() => {
        selectCallCount++;
        // 1er appel : vérification unicité du nom (noConflict)
        // 2ème appel : resolveAppUserId (retourne l'utilisateur)
        return selectCallCount === 1 ? noConflictChain : userChain;
      });
      const insertFn = mock(() => insertChain);

      const db = { db: { select: selectFn, insert: insertFn } };
      const svc = new ExercisesService(db as never);

      const result = await svc.create(TENANT_ID, USER_ID, {
        name: "Nouveau exercice",
      });

      expect(result!.name).toBe("Nouveau exercice");
      expect(insertFn).toHaveBeenCalled();
    });

    it("lève ConflictException si le nom existe déjà dans le tenant", async () => {
      const conflictChain = {
        from: () => conflictChain,
        where: () => conflictChain,
        orderBy: () => Promise.resolve([{ id: EXERCISE_ID }]),
        limit: () => Promise.resolve([{ id: EXERCISE_ID }]),
      };

      const db = { db: { select: mock(() => conflictChain) } };
      const svc = new ExercisesService(db as never);

      await expect(
        svc.create(TENANT_ID, USER_ID, { name: "Curl biceps" }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe("update()", () => {
    it("met à jour un exercice personnalisé du tenant", async () => {
      const updatedExercise = { ...customExercise, name: "Curl barre" };

      const findChain = {
        from: () => findChain,
        where: () => findChain,
        orderBy: () => Promise.resolve([customExercise]),
        limit: () => Promise.resolve([customExercise]),
      };

      // 2ème appel : vérification unicité du nom → pas de conflit
      const noConflictChain = {
        from: () => noConflictChain,
        where: () => noConflictChain,
        orderBy: () => Promise.resolve([]),
        limit: () => Promise.resolve([]),
      };

      const updateChain = {
        set: () => updateChain,
        where: () => updateChain,
        returning: () => Promise.resolve([updatedExercise]),
      };

      let selectCallCount = 0;
      const db = {
        db: {
          select: mock(() => {
            selectCallCount++;
            return selectCallCount === 1 ? findChain : noConflictChain;
          }),
          update: mock(() => updateChain),
        },
      };
      const svc = new ExercisesService(db as never);

      const result = await svc.update(TENANT_ID, EXERCISE_ID, {
        name: "Curl barre",
      });

      expect(result!.name).toBe("Curl barre");
    });

    it("lève ForbiddenException pour un exercice isGlobal=true", async () => {
      const globalChain = {
        from: () => globalChain,
        where: () => globalChain,
        orderBy: () => Promise.resolve([globalExercise]),
        limit: () => Promise.resolve([globalExercise]),
      };

      const db = { db: { select: mock(() => globalChain) } };
      const svc = new ExercisesService(db as never);

      await expect(
        svc.update(TENANT_ID, GLOBAL_EXERCISE_ID, { name: "Modifié" }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("lève ForbiddenException pour un exercice appartenant à un autre tenant", async () => {
      const otherTenantExercise = { ...customExercise, tenantId: OTHER_TENANT };
      // findOne lève désormais ForbiddenException (403) pour les exercices d'un autre tenant
      const chain = {
        from: () => chain,
        where: () => chain,
        orderBy: () => Promise.resolve([otherTenantExercise]),
        limit: () => Promise.resolve([otherTenantExercise]),
      };

      const db = { db: { select: mock(() => chain) } };
      const svc = new ExercisesService(db as never);

      await expect(
        svc.update(TENANT_ID, EXERCISE_ID, { name: "Modifié" }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("lève NotFoundException pour un id inexistant", async () => {
      const emptyChain = {
        from: () => emptyChain,
        where: () => emptyChain,
        orderBy: () => Promise.resolve([]),
        limit: () => Promise.resolve([]),
      };

      const db = { db: { select: mock(() => emptyChain) } };
      const svc = new ExercisesService(db as never);

      await expect(
        svc.update(TENANT_ID, "00000000-0000-0000-0000-000000000000", {
          name: "X",
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe("archive()", () => {
    it("met isActive=false sur un exercice personnalisé du tenant", async () => {
      const archivedExercise = { ...customExercise, isActive: false };

      const findChain = {
        from: () => findChain,
        where: () => findChain,
        orderBy: () => Promise.resolve([customExercise]),
        limit: () => Promise.resolve([customExercise]),
      };

      const updateChain = {
        set: () => updateChain,
        where: () => updateChain,
        returning: () => Promise.resolve([archivedExercise]),
      };

      const db = {
        db: {
          select: mock(() => findChain),
          update: mock(() => updateChain),
        },
      };
      const svc = new ExercisesService(db as never);

      const result = await svc.archive(TENANT_ID, EXERCISE_ID);

      expect(result!.isActive).toBe(false);
    });

    it("lève ForbiddenException pour un exercice isGlobal=true", async () => {
      const globalChain = {
        from: () => globalChain,
        where: () => globalChain,
        orderBy: () => Promise.resolve([globalExercise]),
        limit: () => Promise.resolve([globalExercise]),
      };

      const db = { db: { select: mock(() => globalChain) } };
      const svc = new ExercisesService(db as never);

      await expect(
        svc.archive(TENANT_ID, GLOBAL_EXERCISE_ID),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("lève ForbiddenException si l'exercice appartient à un autre tenant", async () => {
      const otherTenantExercise = { ...customExercise, tenantId: OTHER_TENANT };
      const chain = {
        from: () => chain,
        where: () => chain,
        orderBy: () => Promise.resolve([otherTenantExercise]),
        limit: () => Promise.resolve([otherTenantExercise]),
      };

      const db = { db: { select: mock(() => chain) } };
      const svc = new ExercisesService(db as never);

      await expect(svc.archive(TENANT_ID, EXERCISE_ID)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });
});
