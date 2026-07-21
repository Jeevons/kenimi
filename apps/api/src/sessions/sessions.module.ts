import { Module } from "@nestjs/common";
import { SessionsController } from "./sessions.controller";
import { SessionsService } from "./sessions.service";
import { TenantsModule } from "../tenants/tenants.module";
import { AuditService } from "../common/audit/audit.service";

@Module({
  imports: [TenantsModule],
  controllers: [SessionsController],
  providers: [SessionsService, AuditService],
  exports: [SessionsService],
})
export class SessionsModule {}
