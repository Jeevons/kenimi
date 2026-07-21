import { Injectable } from "@nestjs/common";
import { auditLogs } from "@kenimi/shared";
import { DatabaseService } from "../../database/database.service";

type DbInsert = Pick<DatabaseService["db"], "insert">;

@Injectable()
export class AuditService {
  constructor(private readonly db: DatabaseService) {}

  async log(
    params: {
      tenantId: string;
      userId: string;
      action: string;
      resourceType: string;
      resourceId: string;
      ipAddress?: string;
      userAgent?: string | null;
    },
    db: DbInsert = this.db.db,
  ): Promise<void> {
    await db.insert(auditLogs).values({
      tenantId: params.tenantId,
      userId: params.userId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
    });
  }
}
