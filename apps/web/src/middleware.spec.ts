import { describe, it, expect, mock, beforeEach } from 'bun:test'
import { middleware } from './middleware'
import { NextRequest } from 'next/server'

// Mock de la fonction fetch globale
const originalFetch = global.fetch

describe('Middleware', () => {
  beforeEach(() => {
    // Restaurer le mock avant chaque test
    global.fetch = originalFetch
  })

  it('should redirect to /login with callbackUrl if no session and on protected route', async () => {
    const req = {
      nextUrl: { pathname: '/dashboard', search: '?tab=settings' },
      url: 'http://localhost:3000/dashboard?tab=settings',
      cookies: {
        get: mock(() => undefined),
      },
    } as unknown as NextRequest

    const response = await middleware(req)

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

    const response = await middleware(req)

    // No redirect => NextResponse.next() returns a generic response object without location
    expect(response.headers.get('location')).toBeNull()
  })

  it('should redirect to /register if session exists but emailVerified is false', async () => {
    const req = {
      nextUrl: { pathname: '/dashboard', search: '' },
      url: 'http://localhost:3000/dashboard',
      cookies: {
        get: mock((name: string) => name === 'better-auth.session_token' ? { value: 'token123' } : undefined),
      },
      headers: {
        get: mock(() => 'better-auth.session_token=token123'),
      },
    } as unknown as NextRequest

    global.fetch = mock(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ user: { emailVerified: false } }),
      })
    ) as unknown as typeof fetch

    const response = await middleware(req)

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost:3000/verify-email')
  })

  it('should not redirect if session exists and emailVerified is true', async () => {
    const req = {
      nextUrl: { pathname: '/dashboard', search: '' },
      url: 'http://localhost:3000/dashboard',
      cookies: {
        get: mock((name: string) => name === 'better-auth.session_token' ? { value: 'token123' } : undefined),
      },
      headers: {
        get: mock(() => 'better-auth.session_token=token123'),
      },
    } as unknown as NextRequest

    global.fetch = mock(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ user: { emailVerified: true } }),
      })
    ) as unknown as typeof fetch

    const response = await middleware(req)

    expect(response.headers.get('location')).toBeNull() // NextResponse.next()
  })

  it('should redirect to /login if API fetch fails (invalid session)', async () => {
    const req = {
      nextUrl: { pathname: '/dashboard', search: '' },
      url: 'http://localhost:3000/dashboard',
      cookies: {
        get: mock((name: string) => name === 'better-auth.session_token' ? { value: 'token123' } : undefined),
      },
      headers: {
        get: mock(() => 'better-auth.session_token=token123'),
      },
    } as unknown as NextRequest

    global.fetch = mock(() =>
      Promise.resolve({
        ok: false,
      })
    ) as unknown as typeof fetch

    const response = await middleware(req)

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toContain('/login?callbackUrl=%2Fdashboard')
  })
})
