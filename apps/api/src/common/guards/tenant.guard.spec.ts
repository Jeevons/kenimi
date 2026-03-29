import { describe, it, expect, mock, beforeEach } from 'bun:test'
import { ForbiddenException } from '@nestjs/common'
import { TenantGuard } from './tenant.guard'
import type { TenantsService } from '../../tenants/tenants.service'

// Mock du module auth.config
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockGetSession = mock(async (): Promise<any> => null)

mock.module('../../auth/auth.config', () => ({
  auth: {
    api: {
      getSession: mockGetSession,
    },
  },
}))

// Mock TenantsService
const mockFindByOrganizationId = mock(async (_orgId: string) => null as { id: string; subscriptionStatus: string } | null)
const mockTenantsService = {
  findByOrganizationId: mockFindByOrganizationId,
} as unknown as TenantsService

function makeContext(url: string, headers: Record<string, string> = {}) {
  const request = { url, headers, tenantId: undefined as string | undefined }
  return {
    switchToHttp: () => ({
      getRequest: <T>() => request as T,
    }),
  } as Parameters<TenantGuard['canActivate']>[0]
}

describe('TenantGuard', () => {
  let guard: TenantGuard

  beforeEach(() => {
    guard = new TenantGuard(mockTenantsService)
    mockGetSession.mockClear()
    mockFindByOrganizationId.mockClear()
  })

  it('bypasse les routes /api/auth (startsWith)', async () => {
    const ctx = makeContext('/api/auth/sign-in')
    const result = await guard.canActivate(ctx)
    expect(result).toBe(true)
    expect(mockGetSession).not.toHaveBeenCalled()
  })

  it('lève ForbiddenException si pas de session', async () => {
    mockGetSession.mockResolvedValue(null)
    const ctx = makeContext('/api/v1/patients')
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException)
  })

  it('lève ForbiddenException si session sans activeOrganizationId', async () => {
    mockGetSession.mockResolvedValue({ session: { activeOrganizationId: null } })
    const ctx = makeContext('/api/v1/patients')
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException)
  })

  it('lève ForbiddenException si tenant introuvable en DB', async () => {
    mockGetSession.mockResolvedValue({ session: { activeOrganizationId: 'org-123' } })
    mockFindByOrganizationId.mockResolvedValue(null)
    const ctx = makeContext('/api/v1/patients')
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException)
  })

  it('injecte tenantId (UUID) et retourne true si tenant trouvé', async () => {
    const orgId = 'org-123'
    const tenantUuid = 'tenant-uuid-456'
    mockGetSession.mockResolvedValue({ session: { activeOrganizationId: orgId } })
    mockFindByOrganizationId.mockResolvedValue({ id: tenantUuid, subscriptionStatus: 'trial' })

    const request = { url: '/api/v1/patients', headers: {}, tenantId: undefined as string | undefined }
    const ctx = {
      switchToHttp: () => ({
        getRequest: <T>() => request as T,
      }),
    } as Parameters<TenantGuard['canActivate']>[0]

    const result = await guard.canActivate(ctx)
    expect(result).toBe(true)
    expect(request.tenantId).toBe(tenantUuid)
    expect(mockFindByOrganizationId).toHaveBeenCalledWith(orgId)
  })
})
