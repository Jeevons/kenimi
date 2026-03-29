import { Injectable, NotFoundException } from '@nestjs/common'
import { eq, and } from 'drizzle-orm'
import { DatabaseService } from '../database/database.service'
import { users, tenants } from '@kenimi/shared'
import { AuthMeResponseDto } from './dto/auth-me-response.dto'

@Injectable()
export class AuthService {
  constructor(private readonly db: DatabaseService) {}

  async getMe(betterAuthUserId: string, tenantId: string, emailVerified: boolean): Promise<AuthMeResponseDto> {
    const [user] = await this.db.db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(users)
      .where(and(eq(users.betterAuthUserId, betterAuthUserId), eq(users.tenantId, tenantId)))
      .limit(1)

    if (!user) {
      throw new NotFoundException('USER_NOT_FOUND')
    }

    const [tenant] = await this.db.db
      .select({
        id: tenants.id,
        name: tenants.name,
        subscriptionStatus: tenants.subscriptionStatus,
        trialEndsAt: tenants.trialEndsAt,
      })
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1)

    if (!tenant) {
      throw new NotFoundException('TENANT_NOT_FOUND')
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        subscriptionStatus: tenant.subscriptionStatus,
        trialEndsAt: tenant.trialEndsAt,
      },
    }
  }
}
