import prisma from '@/lib/prisma';
import { UserRole, UserStatus, Prisma } from '@prisma/client';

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
    lastSessionDate: p.patientSessions[0]?.scheduledStartAt.toISOString() || null,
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
      scheduledStartAt: s.scheduledStartAt.toISOString(),
      scheduledEndAt: s.scheduledEndAt.toISOString(),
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
