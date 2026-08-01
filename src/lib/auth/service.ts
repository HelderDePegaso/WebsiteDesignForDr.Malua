import prisma from '@/lib/prisma';
import { UserRole, User } from '@prisma/client';
import {
  detectIdentifierType,
  normalizeEmail,
  normalizePhone,
  isValidEmail,
  isValidPhone,
} from './identifier';
import { hashPassword, verifyPassword } from './password';
import { createAuthToken, AuthTokenPayload } from './jwt';

export type PublicUser = Omit<User, 'passwordHash'>;

export interface RegisterInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword?: string;
}

/**
 * Removes sensitive fields from User entity.
 */
export function sanitizeUser(user: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

/**
 * Authenticates user via single identifier (Email OR Phone) and password.
 */
export async function loginUser(identifier: string, password: string): Promise<{ user: PublicUser; token: string }> {
  const trimmedId = identifier.trim();
  const trimmedPassword = password;

  if (!trimmedId || !trimmedPassword) {
    throw new Error('Credenciais inválidas');
  }

  const idType = detectIdentifierType(trimmedId);
  if (idType === 'INVALID') {
    throw new Error('Credenciais inválidas');
  }

  let user: User | null = null;

  if (idType === 'EMAIL') {
    const normalizedEmail = normalizeEmail(trimmedId);
    user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
  } else if (idType === 'PHONE') {
    const normalizedPh = normalizePhone(trimmedId);
    // Find matching phone number in database
    user = await prisma.user.findFirst({
      where: {
        OR: [
          { phoneNumber: trimmedId },
          { phoneNumber: normalizedPh },
        ],
      },
    });
  }

  if (!user || !user.isActive) {
    throw new Error('Credenciais inválidas');
  }

  const isValidPassword = await verifyPassword(trimmedPassword, user.passwordHash);
  if (!isValidPassword) {
    throw new Error('Credenciais inválidas');
  }

  // Create JWT Auth Token
  const tokenPayload: AuthTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
  };

  const token = await createAuthToken(tokenPayload);

  return {
    user: sanitizeUser(user),
    token,
  };
}

/**
 * Registers a new patient account with validation.
 */
export async function registerUser(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
  const fullName = input.fullName?.trim();
  const rawEmail = input.email?.trim();
  const rawPhone = input.phoneNumber?.trim();
  const password = input.password;
  const confirmPassword = input.confirmPassword;

  // 1. Mandatory field checks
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
  const phoneNumber = normalizePhone(rawPhone);

  // 2. Check duplicate email
  const existingEmailUser = await prisma.user.findUnique({
    where: { email },
  });
  if (existingEmailUser) {
    throw new Error('Este endereço de e-mail já está em uso.');
  }

  // 3. Check duplicate phone number
  const existingPhoneUser = await prisma.user.findFirst({
    where: {
      OR: [
        { phoneNumber: rawPhone },
        { phoneNumber },
      ],
    },
  });
  if (existingPhoneUser) {
    throw new Error('Este número de telemóvel já está em uso.');
  }

  // 4. Hash password
  const passwordHash = await hashPassword(password);

  // 5. Create user with PATIENT role
  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      phoneNumber: rawPhone, // Store original formatted or normalized string
      passwordHash,
      role: UserRole.PATIENT,
      isActive: true,
    },
  });

  // 6. Generate token for auto-login
  const tokenPayload: AuthTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
  };

  const token = await createAuthToken(tokenPayload);

  return {
    user: sanitizeUser(user),
    token,
  };
}

/**
 * Gets user from database by decoded JWT payload subject ID.
 */
export async function getUserById(userId: string): Promise<PublicUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return sanitizeUser(user);
}
