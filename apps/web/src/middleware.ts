import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Routes publiques (pas de redirect si non authentifié)
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/reset-password',
  '/api/',
]

// Nom du cookie session Better Auth (par défaut)
const SESSION_COOKIE = 'better-auth.session_token'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p))

  const sessionCookie = request.cookies.get(SESSION_COOKIE)

  if (!sessionCookie && !isPublicPath) {
    const { search } = request.nextUrl
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Exclure les fichiers statiques Next.js et les fichiers publics
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
