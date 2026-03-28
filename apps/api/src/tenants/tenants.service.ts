import { Injectable } from '@nestjs/common'
import { DatabaseService } from '../database/database.service'
import { eq } from 'drizzle-orm'
import { tenants } from '@kenimi/shared'

@Injectable()
export class TenantsService {
  constructor(private readonly db: DatabaseService) {}

  async findByOrganizationId(organizationId: string) {
    const [tenant] = await this.db.db
      .select({ id: tenants.id, subscriptionStatus: tenants.subscriptionStatus })
      .from(tenants)
      .where(eq(tenants.organizationId, organizationId))
      .limit(1)
    return tenant ?? null
  }
}
