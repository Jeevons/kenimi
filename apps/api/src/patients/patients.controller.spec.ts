import { describe, it, expect, beforeAll, beforeEach, mock } from "bun:test";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import type { CreatePatientDto } from "./dto/create-patient.dto";

describe("PatientsController", () => {
  let PatientsController: typeof import("./patients.controller").PatientsController;
  let controller: InstanceType<typeof PatientsController>;
  let service: {
    create: ReturnType<typeof mock>;
    list: ReturnType<typeof mock>;
    findOne: ReturnType<typeof mock>;
    getExercisesHistory: ReturnType<typeof mock>;
    update: ReturnType<typeof mock>;
    archive: ReturnType<typeof mock>;
  };

  beforeAll(async () => {
    process.env.DATABASE_URL ??= "postgres://test:test@localhost:5432/test";
    process.env.BETTER_AUTH_SECRET ??= "test-secret";
    process.env.RESEND_API_KEY ??= "re_test";
    const mod = await import("./patients.controller");
    PatientsController = mod.PatientsController;
  });

  beforeEach(() => {
    service = {
      create: mock(() => Promise.resolve({ id: "patient-uuid-1" })),
      list: mock(() =>
        Promise.resolve({
          data: [],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
        }),
      ),
      findOne: mock(() =>
        Promise.resolve({
          id: "patient-uuid-1",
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
      ),
      getExercisesHistory: mock(() => Promise.resolve([])),
      update: mock(() =>
        Promise.resolve({
          id: "patient-uuid-1",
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
      ),
      archive: mock(() =>
        Promise.resolve({
          id: "patient-uuid-1",
          firstName: "Jean",
          lastName: "Dupont",
          dateOfBirth: null,
          pathology: null,
          isArchived: true,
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
      ),
    };
    controller = new PatientsController(service as never);
  });

  describe("create", () => {
    it("appelle le service avec tenant et utilisateur session", async () => {
      const req = {
        user: { id: "better-auth-id" },
        tenantId: "tenant-1",
      } as unknown as Request;
      const dto = {
        firstName: "Marie",
        lastName: "Martin",
      } as CreatePatientDto;

      const out = await controller.create(req, dto);

      expect(service.create).toHaveBeenCalledWith(
        "tenant-1",
        "better-auth-id",
        dto,
      );
      expect(out).toEqual({ id: "patient-uuid-1" });
    });

    it("rejette sans utilisateur session", async () => {
      const req = { tenantId: "t1" } as unknown as Request;
      await expect(
        controller.create(req, {
          firstName: "A",
          lastName: "B",
        } as CreatePatientDto),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it("rejette sans tenant", async () => {
      const req = { user: { id: "u1" } } as unknown as Request;
      await expect(
        controller.create(req, {
          firstName: "A",
          lastName: "B",
        } as CreatePatientDto),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe("list", () => {
    it("passe tenantId et query au service", async () => {
      const req = { tenantId: "tenant-1" } as unknown as Request;
      const query = { page: 2, limit: 10, archive: "all" as const };

      await controller.list(req, query);

      expect(service.list).toHaveBeenCalledWith("tenant-1", query);
    });

    it("rejette sans tenant", async () => {
      const req = {} as unknown as Request;
      await expect(controller.list(req, {})).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe("getOne", () => {
    it("passe tenant et id au service", async () => {
      const req = { tenantId: "tenant-1" } as unknown as Request;
      await controller.getOne(req, "550e8400-e29b-41d4-a716-446655440000");
      expect(service.findOne).toHaveBeenCalledWith(
        "tenant-1",
        "550e8400-e29b-41d4-a716-446655440000",
      );
    });
  });

  describe("getExercisesHistory", () => {
    it("passe tenant et id au service", async () => {
      const req = { tenantId: "tenant-1" } as unknown as Request;
      const id = "550e8400-e29b-41d4-a716-446655440000";
      await controller.getExercisesHistory(req, id);
      expect(service.getExercisesHistory).toHaveBeenCalledWith("tenant-1", id);
    });

    it("rejette sans tenant", async () => {
      const req = {} as unknown as Request;
      await expect(
        controller.getExercisesHistory(
          req,
          "550e8400-e29b-41d4-a716-446655440000",
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe("update", () => {
    it("passe tenant, user, id et dto au service", async () => {
      const req = {
        user: { id: "better-auth-id" },
        tenantId: "tenant-1",
      } as unknown as Request;
      const dto = { firstName: "Jeanne" };
      await controller.update(
        req,
        "550e8400-e29b-41d4-a716-446655440000",
        dto as never,
      );
      expect(service.update).toHaveBeenCalledWith(
        "tenant-1",
        "better-auth-id",
        "550e8400-e29b-41d4-a716-446655440000",
        dto,
      );
    });

    it("rejette sans session utilisateur", async () => {
      const req = { tenantId: "t1" } as unknown as Request;
      await expect(
        controller.update(
          req,
          "550e8400-e29b-41d4-a716-446655440000",
          {} as never,
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it("rejette sans tenant", async () => {
      const req = { user: { id: "u1" } } as unknown as Request;
      await expect(
        controller.update(
          req,
          "550e8400-e29b-41d4-a716-446655440000",
          {} as never,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe("archive", () => {
    it("passe tenant, user, id et métadonnées requête au service", async () => {
      const req = {
        user: { id: "better-auth-id" },
        tenantId: "tenant-1",
        ip: "127.0.0.1",
        headers: { "user-agent": "jest" },
      } as unknown as Request;
      const id = "550e8400-e29b-41d4-a716-446655440000";
      await controller.archive(req, id);
      expect(service.archive).toHaveBeenCalledWith(
        "tenant-1",
        "better-auth-id",
        id,
        {
          ipAddress: "127.0.0.1",
          userAgent: "jest",
        },
      );
    });

    it("rejette sans session utilisateur", async () => {
      const req = { tenantId: "t1" } as unknown as Request;
      await expect(
        controller.archive(req, "550e8400-e29b-41d4-a716-446655440000"),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it("rejette sans tenant", async () => {
      const req = { user: { id: "u1" } } as unknown as Request;
      await expect(
        controller.archive(req, "550e8400-e29b-41d4-a716-446655440000"),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
