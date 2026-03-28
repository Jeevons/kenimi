import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger } from '@nestjs/common'
import { Request } from 'express'
import { auth } from '../../auth/auth.config'

// Étendre le type Request Express pour inclure tenantId
declare module 'express' {
  interface Request {
    tenantId?: string
  }
}

@Injectable()
export class TenantGuard implements CanActivate {
  private readonly logger = new Logger(TenantGuard.name)

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>()

    // Bypass : routes Better Auth — vérification ancrée sur le préfixe /api/auth
    if (request.url.startsWith('/api/auth')) {
      return true
    }

    // Récupérer la session Better Auth
    const session = await auth.api.getSession({
      headers: new Headers(request.headers as Record<string, string>),
    }).catch((err: unknown) => {
      this.logger.error('getSession failed — infrastructure error', err)
      return null
    })

    // activeOrganizationId injecté par le plugin organization
    const tenantId = session?.session?.activeOrganizationId

    if (!tenantId) {
      throw new ForbiddenException('FORBIDDEN')
    }

    request.tenantId = tenantId
    return true
  }
}
