import { SignJWT, jwtVerify } from 'jose';
import { UserRole } from '@prisma/client';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  fullName: string;
}

const JWT_SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'dr-malua-super-secret-jwt-key-development-2026'
);

const JWT_ISSUER = 'dr-malua-auth';
const JWT_AUDIENCE = 'dr-malua-app';
const JWT_EXPIRATION = '7d';

/**
 * Creates a signed JWT auth token using 'jose'.
 */
export async function createAuthToken(payload: AuthTokenPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setExpirationTime(JWT_EXPIRATION)
    .sign(JWT_SECRET_KEY);
}

/**
 * Verifies a JWT token and returns its decoded payload, or null if invalid/expired.
 */
export async function verifyAuthToken(token: string): Promise<AuthTokenPayload | null> {
  try {
    const verified = await jwtVerify(token, JWT_SECRET_KEY, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    const payload = verified.payload;
    if (!payload.sub || !payload.email || !payload.role) {
      return null;
    }

    return {
      sub: payload.sub as string,
      email: payload.email as string,
      role: payload.role as UserRole,
      fullName: (payload.fullName as string) || '',
    };
  } catch {
    return null;
  }
}
