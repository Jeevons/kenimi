import { Controller, Get, Query, ServiceUnavailableException } from '@nestjs/common'
import { user as authUser } from '@kenimi/shared'
import { eq } from 'drizzle-orm'
import { db } from './auth.config'

@Controller('auth')
export class AuthController {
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
}
