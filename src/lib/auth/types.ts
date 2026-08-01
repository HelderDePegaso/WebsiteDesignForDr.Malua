export type UserRole = 'ADMIN' | 'PATIENT';

export interface PublicUser {
  id: string;
  role: UserRole;
  fullName: string;
  phoneNumber: string;
  email: string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword?: string;
}
