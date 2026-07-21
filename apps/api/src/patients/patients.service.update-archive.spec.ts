import { describe, it, expect, mock } from "bun:test";
import { NotFoundException } from "@nestjs/common";
import { PatientsService } from "./patients.service";

describe("PatientsService — update / archive", () => {
  it("update : NotFoundException si aucune ligne ne correspond au tenant", async () => {
    const returning = mock(() => Promise.resolve([]));
    const where = mock(() => ({ returning }));
    const set = mock(() => ({ where }));
    const updateFn = mock(() => ({ set }));
    const transaction = mock(
      async (fn: (tx: { update: () => unknown }) => Promise<void>) => {
        const tx = { update: updateFn };
        await fn(tx);
      },
    );

    const db = { db: { transaction } };
    const audit = { log: mock(() => Promise.resolve()) };

    const svc = new PatientsService(db as never, audit as never);

    (
      svc as unknown as {
        resolveAppUserId: (a: string, b: string) => Promise<string>;
      }
    ).resolveAppUserId = mock(() => Promise.resolve("app-user-uuid"));

    await expect(
      svc.update(
        "tenant-1",
        "better-auth",
        "550e8400-e29b-41d4-a716-446655440000",
        {
          firstName: "Zoe",
        },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateFn).toHaveBeenCalled();
    expect(set).toHaveBeenCalled();
    expect(where).toHaveBeenCalled();
    expect(returning).toHaveBeenCalled();
    expect(audit.log).not.toHaveBeenCalled();
  });

  it("archive : NotFoundException si aucune ligne archivée (tenant / id)", async () => {
    const transaction = mock(
      async (fn: (tx: { update: () => unknown }) => Promise<void>) => {
        const tx = {
          update: () => ({
            set: () => ({
              where: () => ({
                returning: () => Promise.resolve([]),
              }),
            }),
          }),
        };
        await fn(tx);
      },
    );

    const db = { db: { transaction } };
    const audit = { log: mock(() => Promise.resolve()) };
    const svc = new PatientsService(db as never, audit as never);

    (
      svc as unknown as {
        resolveAppUserId: (a: string, b: string) => Promise<string>;
      }
    ).resolveAppUserId = mock(() => Promise.resolve("app-user-uuid"));

    await expect(
      svc.archive(
        "tenant-1",
        "better-auth",
        "550e8400-e29b-41d4-a716-446655440000",
        {},
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(audit.log).not.toHaveBeenCalled();
  });
});
