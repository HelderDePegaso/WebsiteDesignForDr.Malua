import prisma from '@/lib/prisma';
import { UserRole, UserStatus, Gender, PatientOnboardingStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { normalizeEmail, normalizePhone } from '@/lib/auth/identifier';

export interface CreatePatientInput {
  fullName: string;
  email?: string;
  phone?: string;
  password?: string;          // if empty, auto-generated
  createAccount?: boolean;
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

  const where: Prisma.PatientRecordWhereInput = {};

  if (query.status && query.status !== 'ALL') {
    where.account = { is: { status: query.status as UserStatus } };
  }

  if (query.search?.trim()) {
    const term = query.search.trim();
    where.OR = [
      { fullName: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { patientCode: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [totalCount, patients] = await Promise.all([
    prisma.patientRecord.count({ where }),
    prisma.patientRecord.findMany({
      where,
      skip,
      take: limit,
      include: {
        account: { select: { id: true, status: true } },
        sessions: {
          orderBy: { scheduledStartAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { sessions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const items = patients.map((p) => ({
    id: p.id,
    clinicalUserId: p.account?.id || null,
    patientCode: p.patientCode,
    fullName: p.fullName,
    email: p.email,
    phone: p.phone,
    status: p.account?.status || null,
    accountLinked: Boolean(p.account),
    address: p.address,
    emergencyContactName: p.emergencyContactName,
    emergencyContactPhone: p.emergencyContactPhone,
    onboardingStatus: p.onboardingStatus,
    totalSessions: p._count.sessions,
    lastSessionDate: p.sessions[0]?.scheduledStartAt?.toISOString() || null,
    lastSessionStatus: p.sessions[0]?.status || null,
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
  const patient = await prisma.patientRecord.findUnique({
    where: { id: patientId },
    include: {
      account: {
        include: {
          patientProfile: {
            include: { documents: { orderBy: { createdAt: 'desc' } } },
          },
        },
      },
      sessions: {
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
  const account = patient.account;

  return {
    id: patient.id,
    clinicalUserId: account?.id || null,
    accountLinked: Boolean(account),
    patientCode: patient.patientCode,
    fullName: patient.fullName,
    email: patient.email,
    phone: patient.phone,
    status: account?.status || null,
    birthDate: patient.birthDate?.toISOString().split('T')[0] || null,
    gender: patient.gender,
    address: patient.address,
    emergencyContactName: patient.emergencyContactName,
    emergencyContactPhone: patient.emergencyContactPhone,
    onboardingStatus: patient.onboardingStatus,
    createdAt: patient.createdAt.toISOString(),
    sessions: patient.sessions.map((s) => ({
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
    documents: (account?.patientProfile?.documents || []).map((d) => ({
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
  const records = await prisma.patientRecord.findMany({
    where: { patientCode: { startsWith: 'PAT-' } },
    select: { patientCode: true },
  });
  const highest = records.reduce((max, record) => {
    const match = /^PAT-(\d+)$/.exec(record.patientCode);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `PAT-${String(highest + 1).padStart(4, '0')}`;
}

/**
 * Creates a new patient user with a profile.
 * Returns the created patient public data.
 */
export async function createPatient(input: CreatePatientInput) {
  const fullName = input.fullName.trim();
  const email = input.email?.trim() ? normalizeEmail(input.email) : null;
  const phone = input.phone?.trim() ? normalizePhone(input.phone) : null;
  const createAccount = input.createAccount !== false;
  if (!fullName) throw new Error('O nome completo é obrigatório.');
  if (!email && !phone) throw new Error('Informe um telefone para a ficha do paciente.');
  if (createAccount && !phone) throw new Error('O telefone é obrigatório para criar uma conta de paciente.');

  if (createAccount) {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email }] : []),
          ...(phone ? [{ phone }] : []),
        ],
      },
      select: { id: true },
    });
    if (existing) throw new Error('Já existe uma conta com este e-mail ou telefone. Associe a conta à ficha existente.');
  }

  const recordsWithPhone = phone ? await prisma.patientRecord.findMany({
      where: { phone: { not: null } },
      select: { id: true, phone: true, accountUserId: true },
    }) : [];
  const matchingRecord = recordsWithPhone.find((record) =>
    record.phone && normalizePhone(record.phone) === phone,
  ) || null;
  if (matchingRecord && (!createAccount || matchingRecord.accountUserId)) {
    throw new Error('Já existe uma ficha de paciente com este telefone.');
  }
  const patientCode = await generateNextPatientCode();
  const rawPassword = input.password?.trim() || randomBytes(18).toString('base64url');
  const passwordHash = createAccount ? await bcrypt.hash(rawPassword, 10) : null;

  const patient = await prisma.$transaction(async (transaction) => {
    let accountUserId: string | null = null;
    if (createAccount) {
      const user = await transaction.user.create({
        data: {
          fullName,
          email,
          phone,
          passwordHash: passwordHash!,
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
        select: { id: true },
      });
      accountUserId = user.id;
    }

    const recordData = {
      fullName,
      email,
      phone,
      birthDate: input.birthDate ? new Date(input.birthDate) : null,
      gender: input.gender || null,
      address: input.address?.trim() || null,
      emergencyContactName: input.emergencyContactName?.trim() || null,
      emergencyContactPhone: input.emergencyContactPhone?.trim() || null,
      onboardingStatus: input.onboardingStatus || PatientOnboardingStatus.PENDING,
    };
    if (matchingRecord && accountUserId) {
      return transaction.patientRecord.update({
        where: { id: matchingRecord.id },
        data: { ...recordData, accountUserId },
      });
    }

    return transaction.patientRecord.create({
      data: {
        id: accountUserId || undefined,
        patientCode,
        ...recordData,
        accountUserId,
      },
    });
  });

  return {
    id: patient.id,
    clinicalUserId: patient.accountUserId,
    accountLinked: Boolean(patient.accountUserId),
    patientCode,
    fullName: patient.fullName,
    email: patient.email,
    phone: patient.phone,
    status: patient.accountUserId ? UserStatus.ACTIVE : null,
    temporaryPassword: createAccount && !input.password?.trim() ? rawPassword : undefined,
    createdAt: patient.createdAt.toISOString(),
  };
}

export async function linkPatientAccount(patientRecordId: string, userId: string) {
  return prisma.$transaction(async (transaction) => {
    const [record, user] = await Promise.all([
      transaction.patientRecord.findUnique({ where: { id: patientRecordId } }),
      transaction.user.findUnique({
        where: { id: userId },
        include: { patientRecord: true },
      }),
    ]);

    if (!record) throw new Error('Ficha de paciente não encontrada.');
    if (!user || user.role !== UserRole.PATIENT || user.status !== UserStatus.ACTIVE) {
      throw new Error('A conta selecionada não é uma conta de paciente ativa.');
    }
    if (record.accountUserId) throw new Error('Esta ficha já está associada a uma conta.');
    if (user.patientRecord && user.patientRecord.id !== record.id) {
      throw new Error('A conta já está associada a outra ficha de paciente.');
    }
    if (!record.phone || !user.phone || normalizePhone(record.phone) !== normalizePhone(user.phone)) {
      throw new Error('O telefone da conta não corresponde ao telefone desta ficha.');
    }

    return transaction.patientRecord.update({
      where: { id: patientRecordId },
      data: { accountUserId: userId, email: user.email },
      select: { id: true, accountUserId: true, email: true, phone: true },
    });
  });
}
