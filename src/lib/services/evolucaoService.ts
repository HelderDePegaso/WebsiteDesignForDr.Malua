import prisma from '@/lib/prisma';
import { EncounterStatus } from '@prisma/client';

export interface CreateEvolutionInput {
  patientUserId: string;
  psychologistUserId: string;
  title: string;
  summaryNote: string;
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  mentalState?: string;
  wellbeingLevel?: number;
  sessionNumber?: number;
  sessionId?: string;
  encounterId?: string;
  evolutionDate?: string;
}

/**
 * Gets full clinical evolution records and encounters for a specific patient.
 * Always returns real data directly from PostgreSQL.
 */
export async function getPatientEvolutionRecord(patientUserId: string) {
  // 1. Verify patient exists
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: patientUserId },
    select: { userId: true, fullName: true },
  });

  if (!patient) return null;

  // 2. Fetch encounters
  const encounters = await prisma.encounter.findMany({
    where: { patientUserId },
    orderBy: { openedAt: 'desc' },
    include: {
      evolutions: {
        orderBy: { evolutionDate: 'asc' },
      },
    },
  });

  // 3. Fetch all clinical evolution entries ordered chronologically
  const evolutions = await prisma.clinicalEvolution.findMany({
    where: { patientUserId },
    orderBy: { evolutionDate: 'desc' },
    include: {
      session: {
        select: {
          id: true,
          sessionNumber: true,
          scheduledStartAt: true,
          modality: true,
          status: true,
        },
      },
      encounter: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
    },
  });

  const activeEncounter = encounters.find((e) => e.status === EncounterStatus.OPEN) || null;

  return {
    patient: {
      id: patient.userId,
      fullName: patient.fullName,
    },
    activeEncounter: activeEncounter
      ? {
          id: activeEncounter.id,
          title: activeEncounter.title,
          status: activeEncounter.status,
          presentedComplaint: activeEncounter.presentedComplaint,
          clinicalAssessment: activeEncounter.clinicalAssessment,
          summary: activeEncounter.summary,
          openedAt: activeEncounter.openedAt.toISOString(),
          closedAt: activeEncounter.closedAt?.toISOString() || null,
        }
      : null,
    encounters: encounters.map((e) => ({
      id: e.id,
      title: e.title,
      status: e.status,
      presentedComplaint: e.presentedComplaint,
      clinicalAssessment: e.clinicalAssessment,
      summary: e.summary,
      openedAt: e.openedAt.toISOString(),
      closedAt: e.closedAt?.toISOString() || null,
      totalEvolutions: e.evolutions.length,
    })),
    evolutions: evolutions.map((ev) => ({
      id: ev.id,
      encounterId: ev.encounterId,
      encounterTitle: ev.encounter?.title || null,
      sessionId: ev.sessionId,
      sessionNumber: ev.sessionNumber || ev.session?.sessionNumber || null,
      title: ev.title,
      subjective: ev.subjective,
      objective: ev.objective,
      assessment: ev.assessment,
      plan: ev.plan,
      summaryNote: ev.summaryNote,
      mentalState: ev.mentalState,
      wellbeingLevel: ev.wellbeingLevel,
      evolutionDate: ev.evolutionDate.toISOString(),
      createdAt: ev.createdAt.toISOString(),
    })),
    stats: {
      totalEvolutions: evolutions.length,
      firstSessionDate: evolutions.length > 0 ? evolutions[evolutions.length - 1].evolutionDate.toISOString() : null,
      lastSessionDate: evolutions.length > 0 ? evolutions[0].evolutionDate.toISOString() : null,
    },
  };
}

/**
 * Creates a new clinical evolution entry for a patient.
 * Automatically links to active encounter or creates one if none exists.
 */
export async function createClinicalEvolution(input: CreateEvolutionInput) {
  // Verify patient exists
  const patient = await prisma.patientProfile.findUnique({
    where: { userId: input.patientUserId },
  });
  if (!patient) throw new Error('Paciente não encontrado.');

  // Find or create active encounter
  let encounterId = input.encounterId;

  if (!encounterId) {
    let activeEncounter = await prisma.encounter.findFirst({
      where: { patientUserId: input.patientUserId, status: EncounterStatus.OPEN },
    });

    if (!activeEncounter) {
      activeEncounter = await prisma.encounter.create({
        data: {
          patientUserId: input.patientUserId,
          psychologistUserId: input.psychologistUserId,
          title: 'Processo de Acompanhamento Psicológico',
          status: EncounterStatus.OPEN,
          presentedComplaint: input.subjective || 'Primeira consulta de acolhimento',
          clinicalAssessment: input.assessment || 'Em avaliação clínica contínua',
        },
      });
    }

    encounterId = activeEncounter.id;
  }

  // Determine session number if not explicitly passed
  let sessionNumber = input.sessionNumber;
  if (!sessionNumber) {
    const existingCount = await prisma.clinicalEvolution.count({
      where: { patientUserId: input.patientUserId },
    });
    sessionNumber = existingCount + 1;
  }

  // Sanitize wellbeing level (0-10)
  let wellbeingLevel: number | null = null;
  if (input.wellbeingLevel !== undefined && input.wellbeingLevel !== null) {
    const parsed = Number(input.wellbeingLevel);
    if (!isNaN(parsed)) {
      wellbeingLevel = Math.max(0, Math.min(10, parsed));
    }
  }

  const evolution = await prisma.clinicalEvolution.create({
    data: {
      patientUserId: input.patientUserId,
      psychologistUserId: input.psychologistUserId,
      encounterId,
      sessionId: input.sessionId || null,
      sessionNumber,
      title: input.title.trim(),
      summaryNote: input.summaryNote.trim(),
      subjective: input.subjective?.trim() || null,
      objective: input.objective?.trim() || null,
      assessment: input.assessment?.trim() || null,
      plan: input.plan?.trim() || null,
      mentalState: input.mentalState?.trim() || null,
      wellbeingLevel,
      evolutionDate: input.evolutionDate ? new Date(input.evolutionDate) : new Date(),
    },
  });

  return {
    id: evolution.id,
    sessionNumber: evolution.sessionNumber,
    title: evolution.title,
    wellbeingLevel: evolution.wellbeingLevel,
    evolutionDate: evolution.evolutionDate.toISOString(),
  };
}

/**
 * Deletes a clinical evolution entry.
 */
export async function deleteClinicalEvolution(evolutionId: string, patientUserId: string) {
  const evolution = await prisma.clinicalEvolution.findFirst({
    where: { id: evolutionId, patientUserId },
  });
  if (!evolution) throw new Error('Registo de evolução clínica não encontrado.');

  await prisma.clinicalEvolution.delete({
    where: { id: evolutionId },
  });

  return { success: true };
}
