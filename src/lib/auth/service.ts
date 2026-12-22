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
  if (rawEmail && !isValidEmail(rawEmail)) {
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

  if (!rawEmail && !rawPhone) {
    throw new Error('Informe um e-mail ou número de telemóvel.');
  }
  const email = rawEmail ? normalizeEmail(rawEmail) : null;
  const phone = normalizePhone(rawPhone);

  // ── 2. Uniqueness checks ─────────────────────────────────
  const matchingProfile = (await prisma.patientProfile.findFirst({ where: { phone }, include: { user: true } }))
    || (email ? await prisma.patientProfile.findFirst({ where: { email }, include: { user: true } }) : null);
  const [existingEmail, existingPhone] = await Promise.all([
    email ? prisma.user.findUnique({ where: { email } }) : null,
    prisma.user.findFirst({ where: { OR: [{ phone: rawPhone }, { phone }] } }),
  ]);

  if (existingEmail && existingEmail.id !== matchingProfile?.userId) throw new Error('Este endereço de e-mail já está em uso.');
  if (existingPhone && existingPhone.id !== matchingProfile?.userId) throw new Error('Este número de telemóvel já está em uso.');

  // ── 3. Persist ───────────────────────────────────────────
  const passwordHash = await hashPassword(password);

  if (matchingProfile) {
    if (matchingProfile.user.status === UserStatus.ACTIVE) {
      throw new Error('Este paciente já tem uma conta ativa. Inicie sessão.');
    }
    const user = await prisma.$transaction(async (transaction) => {
      await transaction.patientProfile.update({
        where: { userId: matchingProfile.userId },
        data: { fullName, email, phone },
      });
      return transaction.user.update({
        where: { id: matchingProfile.userId },
        data: { fullName, email, phone, passwordHash, status: UserStatus.ACTIVE },
      });
    });
    const token = await createAuthToken({ sub: user.id, email: user.email ?? '', role: user.role, fullName: user.fullName });
    return { user: sanitizeUser(user), token };
  }

  const patientCode = await generatePatientCode();
  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      phone,
      passwordHash,
      role: UserRole.PATIENT,
      status: UserStatus.ACTIVE,
      patientProfile: {
        create: {
          patientCode,
          fullName,
          email,
          phone,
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
  const profiles = await prisma.patientProfile.findMany({
    where: { patientCode: { startsWith: 'PAT-' } },
    select: { patientCode: true },
  });
  const highest = profiles.reduce((max, profile) => {
    const match = /^PAT-(\d+)$/.exec(profile.patientCode);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `PAT-${String(highest + 1).padStart(4, '0')}`;
}
