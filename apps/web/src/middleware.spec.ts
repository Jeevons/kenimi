import { describe, it, expect, mock } from 'bun:test'
import { middleware } from './middleware'
import { NextRequest } from 'next/server'

describe('Middleware', () => {
  it('should redirect to /login with callbackUrl if no session cookie on protected route', async () => {
    const req = {
      nextUrl: { pathname: '/dashboard', search: '?tab=settings' },
      url: 'http://localhost:3000/dashboard?tab=settings',
      cookies: {
        get: mock(() => undefined),
      },
    } as unknown as NextRequest

    const response = middleware(req)

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toContain('/login?callbackUrl=%2Fdashboard%3Ftab%3Dsettings')
  })

  it('should not redirect if on a public path without session', async () => {
    const req = {
      nextUrl: { pathname: '/login', search: '' },
      url: 'http://localhost:3000/login',
      cookies: {
        get: mock(() => undefined),
      },
    } as unknown as NextRequest

    const response = middleware(req)

    expect(response.headers.get('location')).toBeNull()
  })

  it('should allow access if session cookie exists on protected route', async () => {
    const req = {
      nextUrl: { pathname: '/dashboard', search: '' },
      url: 'http://localhost:3000/dashboard',
      cookies: {
        get: mock((name: string) => name === 'better-auth.session_token' ? { value: 'token123' } : undefined),
      },
    } as unknown as NextRequest

    const response = middleware(req)

    expect(response.headers.get('location')).toBeNull()
  })

  it('should not redirect on public auth paths (/register, /verify-email, /forgot-password)', async () => {
    const publicPaths = ['/register', '/verify-email', '/forgot-password', '/reset-password']

    for (const path of publicPaths) {
      const req = {
        nextUrl: { pathname: path, search: '' },
        url: `http://localhost:3000${path}`,
        cookies: {
          get: mock(() => undefined),
        },
      } as unknown as NextRequest

      const response = middleware(req)
      expect(response.headers.get('location')).toBeNull()
    }
  })

  it('should not redirect on /api/ paths', async () => {
    const req = {
      nextUrl: { pathname: '/api/health', search: '' },
      url: 'http://localhost:3000/api/health',
      cookies: {
        get: mock(() => undefined),
      },
    } as unknown as NextRequest

    const response = middleware(req)
    expect(response.headers.get('location')).toBeNull()
  })
})
