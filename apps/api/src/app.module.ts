import { Module } from '@nestjs/common'
import { HealthModule } from './health/health.module'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { TenantsModule } from './tenants/tenants.module'

@Module({
  imports: [HealthModule, DatabaseModule, AuthModule, TenantsModule],
})
export class AppModule {}
