import { Module } from '@nestjs/common'
import { HealthModule } from './health/health.module'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { TenantsModule } from './tenants/tenants.module'
import { PatientsModule } from './patients/patients.module'
import { ExercisesModule } from './exercises/exercises.module'
import { SessionsModule } from './sessions/sessions.module'

@Module({
  imports: [
    HealthModule,
    DatabaseModule,
    AuthModule,
    TenantsModule,
    PatientsModule,
    ExercisesModule,
    SessionsModule,
  ],
})
export class AppModule {}
