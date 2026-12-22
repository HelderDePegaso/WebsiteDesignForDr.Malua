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
  role: 'ADMIN' | 'PSYCHOLOGIST' | 'PATIENT';
}

function canAccessClinicalArea(role: TokenPayload['role'], pathname: string): boolean {
  if (role === 'ADMIN') return true;
  if (role !== 'PSYCHOLOGIST') return false;
  return [
    '/admin/agenda',
    '/admin/sessoes',
    '/admin/pacientes',
    '/admin/atendimento-online',
  ].some((base) => pathname === base || pathname.startsWith(`${base}/`));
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
      role: payload.role as TokenPayload['role'],
    };
  } catch {
    // Token expired, malformed, or invalid signature → treat as unauthenticated
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await getSessionFromReq(req);

  if (pathname.startsWith('/patient')) {
    const isInvitedSessionPage = /^\/patient\/sessoes\/[^/]+$/.test(pathname)
      && Boolean(req.cookies.get('call_access')?.value);
    if (!session && !isInvitedSessionPage) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session && session.role !== 'PATIENT') {
      return NextResponse.redirect(new URL('/admin/atendimento-online', req.url));
    }
    return NextResponse.next();
  }

  // ─── 1. Admin Dashboard Pages (/admin, /admin/*) ─────────────────────────
  if (pathname.startsWith('/admin')) {
    // Not authenticated at all → redirect to login with return URL
    if (!session) {
      const loginUrl = new URL('/login', req.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (session.role === 'PSYCHOLOGIST' && pathname === '/admin') {
      return NextResponse.redirect(new URL('/admin/atendimento-online', req.url));
    }

    // Authenticated but not a clinician → redirect to homepage
    if (!canAccessClinicalArea(session.role, pathname)) {
      return NextResponse.redirect(new URL('/?erro=acesso-negado', req.url));
    }

    // Valid admin session → allow through
    return NextResponse.next();
  }

  // ─── 2. Auth Pages Guard (/login, /register) ─────────────────────────────
  // Prevent already-authenticated users from seeing login/register pages,
  // UNLESS they are explicitly being redirected after a failed session check.
  if (pathname === '/login' || pathname === '/register') {
    const hasRedirectOrLogout = req.nextUrl.searchParams.has('redirect') || req.nextUrl.searchParams.has('logout');
    if (session && !hasRedirectOrLogout) {
      return NextResponse.redirect(
        new URL(session.role === 'PATIENT' ? '/' : '/admin/atendimento-online', req.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Run middleware on all paths EXCEPT:
     * - /api/auth/* (login, logout, register, me – must remain public)
     * - Next.js internals (_next/static, _next/image)
     * - Static assets (svg, png, jpg, ico, etc.)
     */
    '/((?!api/auth|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
