import { describe, it, expect, beforeEach, mock } from 'bun:test'

// Mock ENV before imports to avoid Better Auth initialization error
process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test'
process.env.BETTER_AUTH_SECRET = 'test-secret'
process.env.RESEND_API_KEY = 're_test'

import { AuthController } from './auth.controller'
import { UnauthorizedException, ForbiddenException } from '@nestjs/common'
import type { Request } from 'express'
import type { UpdateMeDto } from './dto/update-me.dto'

describe('AuthController', () => {
  let controller: AuthController
  let authService: any

  beforeEach(() => {
    authService = {
      getMe: mock(() => Promise.resolve({
        user: {
          id: '123',
          email: 'test@cabinet.fr',
          firstName: 'Test',
          lastName: 'User',
          emailVerified: true,
          rppsNumber: null,
          preferences: null,
        },
        tenant: {
          id: 'tenant-123',
          name: 'Cabinet Test',
          subscriptionStatus: 'active',
          trialEndsAt: null,
        },
      })),
      updateMe: mock(() => Promise.resolve({
        firstName: 'Test',
        lastName: 'User',
        rppsNumber: null,
        preferences: null,
      })),
    }
    controller = new AuthController(authService)
  })

  describe('getMe', () => {
    it('should return user and tenant info', async () => {
      const mockRequest = {
        user: { id: 'better-auth-id-123', emailVerified: true },
        tenantId: 'tenant-123',
      } as unknown as Request

      const result = await controller.getMe(mockRequest)

      expect(authService.getMe).toHaveBeenCalledWith('better-auth-id-123', 'tenant-123', true)
      expect(result.user.email).toBe('test@cabinet.fr')
      expect(result.tenant.name).toBe('Cabinet Test')
    })

    it('should throw UnauthorizedException if no user in session', async () => {
      const mockRequest = { tenantId: 'tenant-123' } as unknown as Request
      
      try {
        await controller.getMe(mockRequest)
        expect(false).toBe(true)
      } catch (e: unknown) {
        expect(e).toBeInstanceOf(UnauthorizedException)
        expect((e as UnauthorizedException).message).toBe('SESSION_INVALID')
      }
    })

    it('should throw ForbiddenException if no tenant bound in session', async () => {
      const mockRequest = { user: { id: '123' } } as unknown as Request

      try {
        await controller.getMe(mockRequest)
        expect(false).toBe(true)
      } catch (e: unknown) {
        expect(e).toBeInstanceOf(ForbiddenException)
        expect((e as ForbiddenException).message).toBe('TENANT_NOT_BOUND')
      }
    })
  })

  describe('updateMe (PUT /auth/me)', () => {
    it('should call authService.updateMe and return the result', async () => {
      const mockRequest = {
        user: { id: 'better-auth-id-123', emailVerified: true },
        tenantId: 'tenant-123',
      } as unknown as Request
      const dto = { firstName: 'Nouveau', lastName: 'Nom' } as UpdateMeDto

      const result = await controller.updateMe(mockRequest, dto)

      expect(authService.updateMe).toHaveBeenCalledWith('better-auth-id-123', 'tenant-123', dto)
      expect(result).toBeDefined()
    })

    it('should throw UnauthorizedException if no user in session', async () => {
      const mockRequest = { tenantId: 'tenant-123' } as unknown as Request

      try {
        await controller.updateMe(mockRequest, {} as UpdateMeDto)
        expect(false).toBe(true)
      } catch (e: unknown) {
        expect(e).toBeInstanceOf(UnauthorizedException)
        expect((e as UnauthorizedException).message).toBe('SESSION_INVALID')
      }
    })

    it('should throw ForbiddenException if no tenant in session', async () => {
      const mockRequest = { user: { id: '123' } } as unknown as Request

      try {
        await controller.updateMe(mockRequest, {} as UpdateMeDto)
        expect(false).toBe(true)
      } catch (e: unknown) {
        expect(e).toBeInstanceOf(ForbiddenException)
        expect((e as ForbiddenException).message).toBe('TENANT_NOT_BOUND')
      }
    })
  })

  describe('updateMe (PUT /auth/me)', () => {
    it('should call authService.updateMe and return the result', async () => {
      const mockRequest = {
        user: { id: 'better-auth-id-123', emailVerified: true },
        tenantId: 'tenant-123',
      } as unknown as Request
      const dto = { firstName: 'Nouveau', lastName: 'Nom' }

      const result = await controller.updateMe(mockRequest, dto as any)

      expect(authService.updateMe).toHaveBeenCalledWith('better-auth-id-123', 'tenant-123', dto)
      expect(result).toBeDefined()
    })

    it('should throw UnauthorizedException if no user in session', async () => {
      const mockRequest = { tenantId: 'tenant-123' } as unknown as Request

      try {
        await controller.updateMe(mockRequest, {} as any)
        expect(false).toBe(true)
      } catch (e: any) {
        expect(e).toBeInstanceOf(UnauthorizedException)
        expect(e.message).toBe('SESSION_INVALID')
      }
    })

    it('should throw ForbiddenException if no tenant in session', async () => {
      const mockRequest = { user: { id: '123' } } as unknown as Request

      try {
        await controller.updateMe(mockRequest, {} as any)
        expect(false).toBe(true)
      } catch (e: any) {
        expect(e).toBeInstanceOf(ForbiddenException)
        expect(e.message).toBe('TENANT_NOT_BOUND')
      }
    })
  })
})
