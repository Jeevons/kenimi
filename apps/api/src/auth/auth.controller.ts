import { Controller, Get, Put, Body, Query, ServiceUnavailableException, UseGuards, Req, UnauthorizedException, ForbiddenException } from '@nestjs/common'
import type { Request } from 'express'
import { user as authUser } from '@kenimi/shared'
import { eq } from 'drizzle-orm'
import { db } from './auth.config'
import { AuthGuard } from '../common/guards/auth.guard'
import { TenantGuard } from '../common/guards/tenant.guard'
import { AuthService } from './auth.service'
import { AuthMeResponseDto } from './dto/auth-me-response.dto'
import { UpdateMeDto } from './dto/update-me.dto'

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('email-available')
  async emailAvailable(@Query('email') email: string): Promise<{ available: boolean }> {
    if (!email) return { available: true }
    try {
      const [existing] = await db
        .select({ id: authUser.id })
        .from(authUser)
        .where(eq(authUser.email, email.toLowerCase().trim()))
        .limit(1)
      return { available: !existing }
    } catch {
      throw new ServiceUnavailableException('DATABASE_UNAVAILABLE')
    }
  }

  @Get('me')
  @UseGuards(AuthGuard, TenantGuard)
  async getMe(@Req() request: Request): Promise<AuthMeResponseDto> {
    if (!request.user?.id) throw new UnauthorizedException('SESSION_INVALID')
    if (!request.tenantId) throw new ForbiddenException('TENANT_NOT_BOUND')

    return this.authService.getMe(
      request.user.id,
      request.tenantId,
      request.user.emailVerified
    )
  }

  @Put('me')
  @UseGuards(AuthGuard, TenantGuard)
  async updateMe(@Req() request: Request, @Body() dto: UpdateMeDto) {
    if (!request.user?.id) throw new UnauthorizedException('SESSION_INVALID')
    if (!request.tenantId) throw new ForbiddenException('TENANT_NOT_BOUND')
    return this.authService.updateMe(request.user.id, request.tenantId, dto)
  }
}
