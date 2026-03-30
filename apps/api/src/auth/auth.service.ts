import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { eq, and } from 'drizzle-orm'
import { DatabaseService } from '../database/database.service'
import { users, tenants } from '@kenimi/shared'
import { AuthMeResponseDto } from './dto/auth-me-response.dto'
import { UpdateMeDto } from './dto/update-me.dto'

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
        rppsNumber: users.rppsNumber,
        preferences: users.preferences,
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
        rppsNumber: user.rppsNumber ?? null,
        preferences: user.preferences as AuthMeResponseDto['user']['preferences'] ?? null,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        subscriptionStatus: tenant.subscriptionStatus,
        trialEndsAt: tenant.trialEndsAt,
      },
    }
  }

  async updateMe(betterAuthUserId: string, tenantId: string, dto: UpdateMeDto) {
    const updateData: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    }

    if (dto.firstName !== undefined) updateData.firstName = dto.firstName
    if (dto.lastName !== undefined) updateData.lastName = dto.lastName
    if (dto.rppsNumber !== undefined) updateData.rppsNumber = dto.rppsNumber

    try {
      return await this.db.db.transaction(async (tx) => {
        if (dto.preferences !== undefined) {
          const [current] = await tx
            .select({ preferences: users.preferences })
            .from(users)
            .where(and(eq(users.betterAuthUserId, betterAuthUserId), eq(users.tenantId, tenantId)))
            .limit(1)
          const currentPrefs = (current?.preferences ?? {}) as { roundingStep?: number; defaultRER?: number; weightUnit?: string }
          updateData.preferences = {
            roundingStep: currentPrefs.roundingStep,
            defaultRER: currentPrefs.defaultRER,
            weightUnit: currentPrefs.weightUnit,
            ...dto.preferences,
          }
        }

        const [updated] = await tx
          .update(users)
          .set(updateData)
          .where(and(eq(users.betterAuthUserId, betterAuthUserId), eq(users.tenantId, tenantId)))
          .returning({
            firstName: users.firstName,
            lastName: users.lastName,
            rppsNumber: users.rppsNumber,
            preferences: users.preferences,
          })

        if (!updated) throw new NotFoundException('USER_NOT_FOUND')
        return updated
      })
    } catch (err: unknown) {
      if (err instanceof NotFoundException) throw err
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === '23505') {
        throw new ConflictException('RPPS_NUMBER_ALREADY_TAKEN')
      }
      throw err
    }
  }
}
