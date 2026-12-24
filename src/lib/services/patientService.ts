import prisma from '@/lib/prisma';
import { UserRole, UserStatus, Gender, PatientOnboardingStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { isValidEmail, isValidPhone, normalizeEmail, normalizePhone } from '@/lib/auth/identifier';

export interface CreatePatientInput {
  fullName: string;
  email?: string;
  phone?: string;
  password?: string;
  createAccount?: boolean;
  birthDate?: string;
  gender?: Gender;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  onboardingStatus?: PatientOnboardingStatus;
}

export interface PatientListQuery {
  search?: string;
  status?: 'ALL' | 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  page?: number;
  limit?: number;
}

export async function getPatients(query: PatientListQuery) {
  const page = Math.max(1, query.page || 1);
  const limit = Math.min(50, Math.max(1, query.limit || 10));
  const where: Prisma.PatientProfileWhereInput = {};

  if (query.status && query.status !== 'ALL') where.user = { is: { status: query.status as UserStatus } };
  if (query.search?.trim()) {
    const term = query.search.trim();
    where.OR = [
      { fullName: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { patientCode: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [totalCount, profiles] = await Promise.all([
    prisma.patientProfile.count({ where }),
    prisma.patientProfile.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: {
          id: true,
          status: true,
          patientSessions: { orderBy: { scheduledStartAt: 'desc' }, take: 1, select: { scheduledStartAt: true, status: true } },
          _count: { select: { patientSessions: true } },
        } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const items = profiles.map((profile) => ({
    id: profile.userId,
    clinicalUserId: profile.userId,
    patientCode: profile.patientCode,
    isAnonymous: profile.isAnonymous,
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    status: profile.user.status,
    address: profile.address,
    emergencyContactName: profile.emergencyContactName,
    emergencyContactPhone: profile.emergencyContactPhone,
    onboardingStatus: profile.onboardingStatus,
    totalSessions: profile.user._count.patientSessions,
    lastSessionDate: profile.user.patientSessions[0]?.scheduledStartAt?.toISOString() || null,
    lastSessionStatus: profile.user.patientSessions[0]?.status || null,
    createdAt: profile.createdAt.toISOString(),
  }));

  return { items, pagination: { totalItems: totalCount, totalPages: Math.ceil(totalCount / limit), currentPage: page, limit } };
}

export async function getPatientById(patientUserId: string) {
  const profile = await prisma.patientProfile.findUnique({
    where: { userId: patientUserId },
    include: {
      user: { select: { id: true, status: true, patientSessions: {
        include: { serviceArea: true, notes: { orderBy: { createdAt: 'desc' } }, documents: true },
        orderBy: { scheduledStartAt: 'desc' },
      } } },
      documents: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!profile) return null;
  const sessions = profile.user.patientSessions;
  return {
    id: profile.userId,
    clinicalUserId: profile.userId,
    patientCode: profile.patientCode,
    isAnonymous: profile.isAnonymous,
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    status: profile.user.status,
    birthDate: profile.birthDate?.toISOString().split('T')[0] || null,
    gender: profile.gender,
    address: profile.address,
    emergencyContactName: profile.emergencyContactName,
    emergencyContactPhone: profile.emergencyContactPhone,
    onboardingStatus: profile.onboardingStatus,
    createdAt: profile.createdAt.toISOString(),
    sessions: sessions.map((s) => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      encounterSessionNumber: s.encounterSessionNumber,
      scheduledStartAt: s.scheduledStartAt?.toISOString() || null,
      scheduledEndAt: s.scheduledEndAt?.toISOString() || null,
      modality: s.modality,
      status: s.status,
      serviceAreaName: s.serviceArea?.name || null,
      notes: s.notes.map((n) => ({ id: n.id, content: n.content, createdAt: n.createdAt.toISOString() })),
      documents: s.documents.map((d) => ({ id: d.id, fileName: d.fileName, mimeType: d.mimeType, sizeBytes: Number(d.sizeBytes), createdAt: d.createdAt.toISOString() })),
    })),
    documents: profile.documents.map((d) => ({ id: d.id, fileName: d.fileName, mimeType: d.mimeType, sizeBytes: Number(d.sizeBytes), createdAt: d.createdAt.toISOString() })),
  };
}

export async function convertAnonymousPatient(input: {
  patientUserId: string;
  fullName: string;
  email: string;
  phone?: string;
}) {
  const fullName = input.fullName.trim();
  const email = normalizeEmail(input.email);
  const rawPhone = input.phone?.trim() || null;
  if (rawPhone && !isValidPhone(rawPhone)) throw new Error('O telefone deve conter apenas algarismos.');
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (!fullName || !email || !isValidEmail(email)) throw new Error('Informe um nome completo e um e-mail válido.');

  const profile = await prisma.patientProfile.findUnique({ where: { userId: input.patientUserId } });
  if (!profile) throw new Error('Paciente não encontrado.');
  if (!profile.isAnonymous) throw new Error('Este paciente já é uma conta real.');

  const [emailUser, emailProfile, phoneUser, phoneProfile] = await Promise.all([
    prisma.user.findFirst({ where: { email, id: { not: input.patientUserId } }, select: { id: true } }),
    prisma.patientProfile.findFirst({ where: { email, userId: { not: input.patientUserId } }, select: { userId: true } }),
    phone ? prisma.user.findFirst({ where: { phone, id: { not: input.patientUserId } }, select: { id: true } }) : null,
    phone ? prisma.patientProfile.findFirst({ where: { phone, userId: { not: input.patientUserId } }, select: { userId: true } }) : null,
  ]);
  if (emailUser || emailProfile) throw new Error('Este e-mail já está associado a outra conta ou paciente.');
  if (phoneUser || phoneProfile) throw new Error('Este telefone já está associado a outra conta ou paciente.');

  const temporaryPassword = randomBytes(18).toString('base64url');
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const updated = await prisma.$transaction(async (transaction) => {
    const patientProfile = await transaction.patientProfile.update({
      where: { userId: input.patientUserId },
      data: { fullName, email, phone, isAnonymous: false },
    });
    const user = await transaction.user.update({
      where: { id: input.patientUserId },
      data: { fullName, email, phone, passwordHash, status: UserStatus.ACTIVE },
      select: { id: true, status: true },
    });
    return { profile: patientProfile, user };
  });

  return {
    id: updated.user.id,
    fullName: updated.profile.fullName,
    email: updated.profile.email,
    phone: updated.profile.phone,
    status: updated.user.status,
    temporaryPassword,
  };
}

export async function generateNextPatientCode(): Promise<string> {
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

export async function createPatient(input: CreatePatientInput) {
  const fullName = input.fullName.trim();
  const email = input.email?.trim() ? normalizeEmail(input.email) : null;
  const rawPhone = input.phone?.trim() || null;
  if (rawPhone && !isValidPhone(rawPhone)) throw new Error('O telefone deve conter apenas algarismos.');
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  const rawEmergencyContactPhone = input.emergencyContactPhone?.trim() || null;
  if (rawEmergencyContactPhone && !isValidPhone(rawEmergencyContactPhone)) {
    throw new Error('O telefone de emergência deve conter apenas algarismos.');
  }
  const emergencyContactPhone = rawEmergencyContactPhone ? normalizePhone(rawEmergencyContactPhone) : null;
  const activateAccount = input.createAccount !== false;
  if (!fullName) throw new Error('O nome completo é obrigatório.');
  if (!email && !phone) throw new Error('Informe e-mail ou telefone para a ficha do paciente.');

  const duplicateProfile = await prisma.patientProfile.findFirst({ where: { OR: [
    ...(email ? [{ email }] : []), ...(phone ? [{ phone }] : []),
  ] }, select: { userId: true } });
  if (duplicateProfile) throw new Error('Já existe uma ficha de paciente com este e-mail ou telefone.');

  if (activateAccount) {
    const existing = await prisma.user.findFirst({
      where: { OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])] },
      select: { id: true },
    });
    if (existing) throw new Error('Já existe uma conta com este e-mail ou telefone. Associe a conta à ficha existente.');
  }

  const patientCode = await generateNextPatientCode();
  const temporaryPassword = input.password?.trim() || (activateAccount ? randomBytes(18).toString('base64url') : randomBytes(32).toString('base64url'));
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const patient = await prisma.user.create({
    data: {
      fullName,
      email: activateAccount ? email : null,
      phone: activateAccount ? phone : null,
      passwordHash,
      role: UserRole.PATIENT,
      status: activateAccount ? UserStatus.ACTIVE : UserStatus.INACTIVE,
      gender: input.gender || null,
      birthDate: input.birthDate ? new Date(input.birthDate) : null,
      patientProfile: { create: {
        patientCode, fullName, email, phone,
        birthDate: input.birthDate ? new Date(input.birthDate) : null,
        gender: input.gender || null,
        address: input.address?.trim() || null,
        emergencyContactName: input.emergencyContactName?.trim() || null,
        emergencyContactPhone,
        onboardingStatus: input.onboardingStatus || PatientOnboardingStatus.PENDING,
      } },
    },
    include: { patientProfile: true },
  });

  return {
    id: patient.id,
    clinicalUserId: patient.id,
    patientCode: patient.patientProfile!.patientCode,
    fullName: patient.patientProfile!.fullName,
    email: patient.patientProfile!.email,
    phone: patient.patientProfile!.phone,
    status: patient.status,
    temporaryPassword: activateAccount && !input.password?.trim() ? temporaryPassword : undefined,
    createdAt: patient.createdAt.toISOString(),
  };
}
