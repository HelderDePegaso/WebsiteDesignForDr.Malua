import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { getPatientEvolutionRecord, createClinicalEvolution } from '@/lib/services/evolucaoService';
import { hasClinicalAccess } from '@/lib/auth/permissions';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id: patientUserId } = await params;
    const record = await getPatientEvolutionRecord(patientUserId);

    if (!record) {
      return NextResponse.json({ message: 'Paciente não encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: record });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar evolução clínica';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id: patientUserId } = await params;
    const body = await req.json();

    if (!body.title?.trim()) {
      return NextResponse.json({ message: 'O título da evolução é obrigatório.' }, { status: 400 });
    }
    if (!body.summaryNote?.trim()) {
      return NextResponse.json({ message: 'O resumo da evolução é obrigatório.' }, { status: 400 });
    }

    const created = await createClinicalEvolution({
      patientUserId,
      psychologistUserId: payload.sub,
      title: body.title,
      summaryNote: body.summaryNote,
      subjective: body.subjective,
      objective: body.objective,
      assessment: body.assessment,
      plan: body.plan,
      mentalState: body.mentalState,
      wellbeingLevel: body.wellbeingLevel !== undefined && body.wellbeingLevel !== null ? Number(body.wellbeingLevel) : undefined,
      sessionNumber: body.sessionNumber ? Number(body.sessionNumber) : undefined,
      sessionId: body.sessionId || undefined,
      encounterId: body.encounterId || undefined,
      evolutionDate: body.evolutionDate || undefined,
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao registar evolução clínica';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
