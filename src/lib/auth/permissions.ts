import { UserRole } from '@prisma/client';

export function hasClinicalAccess(role: UserRole | string): boolean {
  return role === UserRole.ADMIN || role === UserRole.PSYCHOLOGIST;
}
