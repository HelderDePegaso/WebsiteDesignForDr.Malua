import prisma from '@/lib/prisma';
import { UserRole, UserStatus, Gender, PatientOnboardingStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

export interface CreatePatientInput {
  fullName: string;
  email: string;
  phone?: string;
  password?: string;          // if empty, auto-generated
  birthDate?: string;         // ISO date string YYYY-MM-DD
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

/**
 * Lists patients with real pagination, search, and status filters directly from PostgreSQL.
 */
export async function getPatients(query: PatientListQuery) {
  const page = Math.max(1, query.page || 1);
  const limit = Math.min(50, Math.max(1, query.limit || 10));
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    role: UserRole.PATIENT,
  };

  if (query.status && query.status !== 'ALL') {
    where.status = query.status as UserStatus;
  }

  if (query.search?.trim()) {
    const term = query.search.trim();
    where.OR = [
      { fullName: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { patientProfile: { patientCode: { contains: term, mode: 'insensitive' } } },
    ];
  }

  const [totalCount, patients] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      include: {
        patientProfile: true,
        patientSessions: {
          orderBy: { scheduledStartAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { patientSessions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const items = patients.map((p) => ({
    id: p.id,
    patientCode: p.patientProfile?.patientCode || null,
    fullName: p.fullName,
    email: p.email,
    phone: p.phone,
    status: p.status,
    address: p.patientProfile?.address || null,
    emergencyContactName: p.patientProfile?.emergencyContactName || null,
    emergencyContactPhone: p.patientProfile?.emergencyContactPhone || null,
    onboardingStatus: p.patientProfile?.onboardingStatus || null,
    totalSessions: p._count.patientSessions,
    lastSessionDate: p.patientSessions[0]?.scheduledStartAt ? p.patientSessions[0].scheduledStartAt.toISOString() : null,
    lastSessionStatus: p.patientSessions[0]?.status || null,
    createdAt: p.createdAt.toISOString(),
  }));

  return {
    items,
    pagination: {
      totalItems: totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
      limit,
    },
  };
}

/**
 * Gets a patient's full clinical record including all past sessions, notes, and uploaded documents.
 */
export async function getPatientById(patientId: string) {
  const patient = await prisma.user.findFirst({
    where: {
      id: patientId,
      role: UserRole.PATIENT,
    },
    include: {
      patientProfile: {
        include: {
          documents: {
            orderBy: { createdAt: 'desc' },
          },
        },
      },
      patientSessions: {
        include: {
          serviceArea: true,
          notes: {
            orderBy: { createdAt: 'desc' },
          },
          documents: true,
        },
        orderBy: { scheduledStartAt: 'desc' },
      },
    },
  });

  if (!patient) return null;

  return {
    id: patient.id,
    patientCode: patient.patientProfile?.patientCode || null,
    fullName: patient.fullName,
    email: patient.email,
    phone: patient.phone,
    status: patient.status,
    birthDate: patient.birthDate?.toISOString().split('T')[0] || null,
    gender: patient.gender,
    address: patient.patientProfile?.address || null,
    emergencyContactName: patient.patientProfile?.emergencyContactName || null,
    emergencyContactPhone: patient.patientProfile?.emergencyContactPhone || null,
    onboardingStatus: patient.patientProfile?.onboardingStatus || 'PENDING',
    createdAt: patient.createdAt.toISOString(),
    sessions: patient.patientSessions.map((s) => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      scheduledStartAt: s.scheduledStartAt ? s.scheduledStartAt.toISOString() : null,
      scheduledEndAt: s.scheduledEndAt ? s.scheduledEndAt.toISOString() : null,
      modality: s.modality,
      status: s.status,
      serviceAreaName: s.serviceArea?.name || null,
      notes: s.notes.map((n) => ({
        id: n.id,
        content: n.content,
        createdAt: n.createdAt.toISOString(),
      })),
      documents: s.documents.map((d) => ({
        id: d.id,
        fileName: d.fileName,
        mimeType: d.mimeType,
        sizeBytes: Number(d.sizeBytes),
        createdAt: d.createdAt.toISOString(),
      })),
    })),
    documents: (patient.patientProfile?.documents || []).map((d) => ({
      id: d.id,
      fileName: d.fileName,
      mimeType: d.mimeType,
      sizeBytes: Number(d.sizeBytes),
      createdAt: d.createdAt.toISOString(),
    })),
  };
}

/**
 * Generates the next sequential patient code (PAT-XXXX).
 */
export async function generateNextPatientCode(): Promise<string> {
  const last = await prisma.patientProfile.findFirst({
    where: { patientCode: { startsWith: 'PAT-' } },
    orderBy: { patientCode: 'desc' },
    select: { patientCode: true },
  });

  if (!last?.patientCode) return 'PAT-0001';

  const num = parseInt(last.patientCode.replace('PAT-', ''), 10);
  return `PAT-${String(num + 1).padStart(4, '0')}`;
}

/**
 * Creates a new patient user with a profile.
 * Returns the created patient public data.
 */
export async function createPatient(input: CreatePatientInput) {
  // Validate email uniqueness
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new Error(`Já existe um utilizador com o e-mail "${input.email}".`);

  const patientCode = await generateNextPatientCode();
  const rawPassword = input.password?.trim() || Math.random().toString(36).slice(-10) + 'A1!';
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  const patient = await prisma.user.create({
    data: {
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || null,
      passwordHash,
      role: UserRole.PATIENT,
      status: UserStatus.ACTIVE,
      gender: input.gender || null,
      birthDate: input.birthDate ? new Date(input.birthDate) : null,

      patientProfile: {
        create: {
          patientCode,
          address: input.address?.trim() || null,
          emergencyContactName: input.emergencyContactName?.trim() || null,
          emergencyContactPhone: input.emergencyContactPhone?.trim() || null,
          onboardingStatus: input.onboardingStatus || PatientOnboardingStatus.PENDING,
        },
      },
    },
    include: { patientProfile: true },
  });

  return {
    id: patient.id,
    patientCode,
    fullName: patient.fullName,
    email: patient.email,
    phone: patient.phone,
    status: patient.status,
    temporaryPassword: !input.password?.trim() ? rawPassword : undefined,
    createdAt: patient.createdAt.toISOString(),
  };
}
