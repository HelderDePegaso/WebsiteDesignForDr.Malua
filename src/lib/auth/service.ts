import prisma from '@/lib/prisma';
import { UserRole, UserStatus, User } from '@prisma/client';
import {
  detectIdentifierType,
  normalizeEmail,
  normalizePhone,
  isValidEmail,
  isValidPhone,
} from './identifier';
import { hashPassword, verifyPassword } from './password';
import { createAuthToken, AuthTokenPayload } from './jwt';
import { PublicUser, RegisterInput } from './types';

export type { PublicUser, RegisterInput };

/**
 * Removes sensitive fields from User entity.
 */
export function sanitizeUser(user: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

/**
 * Authenticates a user via email OR phone number and password.
 * Checks that account status is ACTIVE before allowing login.
 */
export async function loginUser(
  identifier: string,
  password: string,
): Promise<{ user: PublicUser; token: string }> {
  const trimmedId = identifier.trim();

  if (!trimmedId || !password) {
    throw new Error('Credenciais inválidas');
  }

  const idType = detectIdentifierType(trimmedId);
  if (idType === 'INVALID') {
    throw new Error('Credenciais inválidas');
  }

  let user: User | null = null;

  if (idType === 'EMAIL') {
    const normalizedEmail = normalizeEmail(trimmedId);
    user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  } else if (idType === 'PHONE') {
    const normalizedPhone = normalizePhone(trimmedId);
    user = await prisma.user.findFirst({
      where: {
        OR: [{ phone: trimmedId }, { phone: normalizedPhone }],
      },
    });
  }

  // Block INACTIVE / BLOCKED accounts with the same generic error to avoid enumeration
  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new Error('Credenciais inválidas');
  }

  const isValidPwd = await verifyPassword(password, user.passwordHash);
  if (!isValidPwd) {
    throw new Error('Credenciais inválidas');
  }

  // Update lastLoginAt asynchronously — don't block the response
  prisma.user
    .update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })
    .catch(() => {
      // Non-critical — ignore if it fails
    });

  const tokenPayload: AuthTokenPayload = {
    sub: user.id,
    email: user.email ?? '',
    role: user.role,
    fullName: user.fullName,
  };

  const token = await createAuthToken(tokenPayload);

  return { user: sanitizeUser(user), token };
}

/**
 * Registers a new PATIENT account.
 * Validates fields, checks uniqueness, hashes password and creates a PatientProfile.
 */
export async function registerUser(
  input: RegisterInput,
): Promise<{ user: PublicUser; token: string }> {
  const fullName = input.fullName?.trim();
  const rawEmail = input.email?.trim();
  const rawPhone = input.phoneNumber?.trim();
  const password = input.password;
  const confirmPassword = input.confirmPassword;

  // ── 1. Field validation ──────────────────────────────────
  if (!fullName || fullName.length < 2) {
    throw new Error('Por favor, informe o seu nome completo.');
  }
  if (!rawEmail || !isValidEmail(rawEmail)) {
    throw new Error('Por favor, informe um endereço de e-mail válido.');
  }
  if (!rawPhone || !isValidPhone(rawPhone)) {
    throw new Error('Por favor, informe um número de telemóvel válido.');
  }
  if (!password || password.length < 6) {
    throw new Error('A palavra-passe deve conter pelo menos 6 caracteres.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new Error('As palavras-passe não coincidem.');
  }

  const email = normalizeEmail(rawEmail);
  const phone = normalizePhone(rawPhone);

  // ── 2. Uniqueness checks ─────────────────────────────────
  const [existingEmail, existingPhone] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.user.findFirst({ where: { OR: [{ phone: rawPhone }, { phone }] } }),
  ]);

  if (existingEmail) throw new Error('Este endereço de e-mail já está em uso.');
  if (existingPhone) throw new Error('Este número de telemóvel já está em uso.');

  // ── 3. Persist ───────────────────────────────────────────
  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      phone: rawPhone,
      passwordHash,
      role: UserRole.PATIENT,
      status: UserStatus.ACTIVE,
      // Automatically create the patient profile with a generated code
      patientProfile: {
        create: {
          patientCode: await generatePatientCode(),
          onboardingStatus: 'PENDING',
        },
      },
    },
  });

  // ── 4. Issue token ───────────────────────────────────────
  const tokenPayload: AuthTokenPayload = {
    sub: user.id,
    email: user.email ?? '',
    role: user.role,
    fullName: user.fullName,
  };

  const token = await createAuthToken(tokenPayload);

  return { user: sanitizeUser(user), token };
}

/**
 * Fetches the current authenticated user by their JWT subject ID.
 * Returns null if the user doesn't exist or is not ACTIVE.
 */
export async function getUserById(userId: string): Promise<PublicUser | null> {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || user.status !== UserStatus.ACTIVE) {
      return null;
    }

    return sanitizeUser(user);
  } catch (error) {
    console.error('Error fetching user by id:', error);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates a unique patient code in the format PAT-NNNN.
 * Finds the current highest code and increments by 1.
 */
async function generatePatientCode(): Promise<string> {
  const last = await prisma.patientProfile.findFirst({
    orderBy: { patientCode: 'desc' },
    select: { patientCode: true },
  });

  if (!last) return 'PAT-0001';

  const num = parseInt(last.patientCode.replace('PAT-', ''), 10) || 0;
  return `PAT-${String(num + 1).padStart(4, '0')}`;
}
