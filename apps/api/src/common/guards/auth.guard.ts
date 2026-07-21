import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common'
import type { Request } from 'express'
import { auth } from '../../auth/auth.config'

type BetterAuthSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>

declare module 'express' {
  interface Request {
    user?: BetterAuthSession['user']
    sessionInfo?: BetterAuthSession['session']
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name)

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>()

    const session = await auth.api.getSession({
      headers: new Headers(
        Object.fromEntries(
          Object.entries(request.headers).map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : (v ?? '')])
        )
      ),
    }).catch((err: unknown) => {
      this.logger.error('getSession failed in AuthGuard', err)
      return null
    })

    if (!session || !session.user) {
      throw new UnauthorizedException('UNAUTHORIZED')
    }

    // Protection supplémentaire : si l'email n'est pas vérifié, on bloque tout 
    // sauf les routes d'auth (pour l'OTP) et /auth/me (pour le frontend)
    const path = request.path
    const isAuthRoute = path.startsWith('/api/auth') || path.startsWith('/api/v1/auth')
    if (!session.user.emailVerified && !isAuthRoute) {
      throw new UnauthorizedException('EMAIL_NOT_VERIFIED')
    }

    request.user = session.user
    request.sessionInfo = session.session

    return true
  }
}
