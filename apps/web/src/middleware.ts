import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Routes publiques (pas de redirect si non authentifié)
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/verify-email',
  '/reset-password',
  '/forgot-password',
  '/api/',
]

// Nom du cookie session Better Auth (par défaut)
const SESSION_COOKIE = 'better-auth.session_token'

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p))

  const sessionCookie = request.cookies.get(SESSION_COOKIE)

  // S'il n'y a pas de cookie et qu'on est sur une route protégée
  if (!sessionCookie && !isPublicPath) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
    return NextResponse.redirect(loginUrl)
  }

  // Si on est sur une route protégée et on a un cookie, on valide la session
  if (sessionCookie && !isPublicPath) {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
      const res = await fetch(`${apiUrl}/api/v1/auth/me`, {
        headers: {
          cookie: request.headers.get('cookie') ?? '',
        },
        signal: AbortSignal.timeout(5000),
      })
      
      if (!res.ok) {
        // Session invalide -> login
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
        return NextResponse.redirect(loginUrl)
      }

      const data = await res.json()
      
      // L'endpoint /auth/me retourne { user, tenant }
      const sessionUser = data?.user
      
      if (sessionUser && !sessionUser.emailVerified) {
        return NextResponse.redirect(new URL('/verify-email', request.url))
      }
    } catch {
      // En cas d'erreur réseau avec l'API, on force la reconnexion par sécurité
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Exclure les fichiers statiques Next.js et les fichiers publics
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
