import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const AUTH_COOKIE_NAME = 'auth_token';

const JWT_SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'dr-malua-super-secret-jwt-key-development-2026'
);
const JWT_ISSUER = 'dr-malua-auth';
const JWT_AUDIENCE = 'dr-malua-app';

interface TokenPayload {
  sub: string;
  email: string;
  role: 'ADMIN' | 'PATIENT';
}

async function getSessionFromReq(req: NextRequest): Promise<TokenPayload | null> {
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const verified = await jwtVerify(token, JWT_SECRET_KEY, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    const payload = verified.payload;
    if (!payload.sub || !payload.role) return null;

    return {
      sub: payload.sub as string,
      email: payload.email as string,
      role: payload.role as 'ADMIN' | 'PATIENT',
    };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await getSessionFromReq(req);

  // 1. Admin Routes Protection (/admin, /admin/*)
  if (pathname.startsWith('/admin')) {
    if (!session) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (session.role !== 'ADMIN') {
      // Patient trying to access admin dashboard -> redirect to home
      return NextResponse.redirect(new URL('/', req.url));
    }

    return NextResponse.next();
  }

  // 2. Auth Pages Protection (/login, /register) for already authenticated users
  if (pathname === '/login' || pathname === '/register') {
    if (session) {
      if (session.role === 'ADMIN') {
        return NextResponse.redirect(new URL('/admin', req.url));
      }
      return NextResponse.redirect(new URL('/', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (auth API endpoints)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
