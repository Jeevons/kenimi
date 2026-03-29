import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger } from '@nestjs/common'
import type { Request } from 'express'
import { auth } from '../../auth/auth.config'
import { TenantsService } from '../../tenants/tenants.service'

// Étendre le type Request Express pour inclure tenantId
declare module 'express' {
  interface Request {
    tenantId?: string
  }
}

@Injectable()
export class TenantGuard implements CanActivate {
  private readonly logger = new Logger(TenantGuard.name)

  constructor(private readonly tenantsService: TenantsService) {}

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

    // activeOrganizationId injecté par le plugin organization (text, ID Better Auth)
    const organizationId = session?.session?.activeOrganizationId
    if (!organizationId) {
      throw new ForbiddenException('FORBIDDEN')
    }

    // Résolution organizationId (Better Auth text) → tenant.id (UUID)
    const tenant = await this.tenantsService.findByOrganizationId(organizationId)
    if (!tenant) {
      throw new ForbiddenException('TENANT_NOT_FOUND')
    }

    request.tenantId = tenant.id
    return true
  }
}
