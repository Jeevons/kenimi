import { Module } from '@nestjs/common'
import { AuditService } from '../common/audit/audit.service'
import { TenantsModule } from '../tenants/tenants.module'
import { PatientsController } from './patients.controller'
import { PatientsService } from './patients.service'

@Module({
  imports: [TenantsModule],
  controllers: [PatientsController],
  providers: [PatientsService, AuditService],
})
export class PatientsModule {}
