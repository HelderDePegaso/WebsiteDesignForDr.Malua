import { UserRole, UserStatus, Gender } from '@prisma/client';

export type { UserRole, UserStatus, Gender };

/**
 * Safe public representation of a User — no passwordHash, no sensitive internals.
 */
export interface PublicUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  birthDate: Date | string | null;
  gender: Gender | null;
  lastLoginAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

/**
 * Input shape for patient self-registration.
 */
export interface RegisterInput {
  fullName: string;
  email?: string | null;
  phoneNumber: string; // kept as phoneNumber for form compatibility; mapped to `phone` in DB
  password: string;
  confirmPassword?: string;
}
