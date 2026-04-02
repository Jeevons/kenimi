import { Module } from '@nestjs/common'
import { TenantsModule } from '../tenants/tenants.module'
import { PatientsController } from './patients.controller'
import { PatientsService } from './patients.service'

@Module({
  imports: [TenantsModule],
  controllers: [PatientsController],
  providers: [PatientsService],
})
export class PatientsModule {}
