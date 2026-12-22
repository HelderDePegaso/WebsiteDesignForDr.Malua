import prisma from '@/lib/prisma';
import { EncounterStatus } from '@prisma/client';

export interface TreatmentPlanInput {
  patientUserId: string;
  psychologistUserId: string;
  encounterId?: string;
  approach?: string;
  goals?: string;
  procedures?: string;
  frequency?: string;
  estimatedDuration?: string;
  medications?: string;
  contraindications?: string;
  notes?: string;
}

/**
 * Returns the active treatment plan for a patient, or null if none exists.
 */
export async function getTreatmentPlan(patientUserId: string) {
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: patientUserId },
    select: { userId: true, fullName: true },
  });

  if (!patient) return null;

  // Get the active encounter so we can link the plan
  const activeEncounter = await prisma.encounter.findFirst({
    where: { patientUserId, status: EncounterStatus.OPEN },
    orderBy: { openedAt: 'desc' },
  });

  // Prefer plan linked to active encounter, otherwise the most recent active plan
  const plan = await prisma.treatmentPlan.findFirst({
    where: {
      patientUserId,
      isActive: true,
      ...(activeEncounter ? { encounterId: activeEncounter.id } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  });

  // Fallback: any active plan if encounter-scoped one not found
  const fallbackPlan =
    plan ??
    (await prisma.treatmentPlan.findFirst({
      where: { patientUserId, isActive: true },
      orderBy: { updatedAt: 'desc' },
    }));

  return {
    patient: { id: patient.userId, fullName: patient.fullName },
    activeEncounter: activeEncounter
      ? {
          id: activeEncounter.id,
          title: activeEncounter.title,
          status: activeEncounter.status,
        }
      : null,
    plan: fallbackPlan
      ? {
          id: fallbackPlan.id,
          encounterId: fallbackPlan.encounterId,
          approach: fallbackPlan.approach,
          goals: fallbackPlan.goals,
          procedures: fallbackPlan.procedures,
          frequency: fallbackPlan.frequency,
          estimatedDuration: fallbackPlan.estimatedDuration,
          medications: fallbackPlan.medications,
          contraindications: fallbackPlan.contraindications,
          notes: fallbackPlan.notes,
          updatedAt: fallbackPlan.updatedAt.toISOString(),
          createdAt: fallbackPlan.createdAt.toISOString(),
        }
      : null,
  };
}

/**
 * Creates or updates the active treatment plan for a patient.
 * If an active plan already exists for the same encounter, it is updated.
 * Otherwise a new plan is created.
 */
export async function upsertTreatmentPlan(input: TreatmentPlanInput) {
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: input.patientUserId },
  });
  if (!patient) throw new Error('Paciente não encontrado.');

  // Resolve encounter
  let encounterId = input.encounterId;
  if (!encounterId) {
    const activeEncounter = await prisma.encounter.findFirst({
      where: { patientUserId: input.patientUserId, status: EncounterStatus.OPEN },
      orderBy: { openedAt: 'desc' },
    });
    encounterId = activeEncounter?.id ?? undefined;
  }

  // Try to find existing active plan
  const existing = await prisma.treatmentPlan.findFirst({
    where: {
      patientUserId: input.patientUserId,
      isActive: true,
      ...(encounterId ? { encounterId } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  });

  const data = {
    approach: input.approach?.trim() || null,
    goals: input.goals?.trim() || null,
    procedures: input.procedures?.trim() || null,
    frequency: input.frequency?.trim() || null,
    estimatedDuration: input.estimatedDuration?.trim() || null,
    medications: input.medications?.trim() || null,
    contraindications: input.contraindications?.trim() || null,
    notes: input.notes?.trim() || null,
  };

  if (existing) {
    const updated = await prisma.treatmentPlan.update({
      where: { id: existing.id },
      data,
    });
    return { id: updated.id, updatedAt: updated.updatedAt.toISOString(), isNew: false };
  }

  const created = await prisma.treatmentPlan.create({
    data: {
      patientUserId: input.patientUserId,
      psychologistUserId: input.psychologistUserId,
      encounterId: encounterId ?? null,
      ...data,
    },
  });
  return { id: created.id, updatedAt: created.updatedAt.toISOString(), isNew: true };
}
