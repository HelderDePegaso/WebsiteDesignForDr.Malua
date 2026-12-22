import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { getTreatmentPlan, upsertTreatmentPlan } from '@/lib/services/tratamentoService';
import { hasClinicalAccess } from '@/lib/auth/permissions';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role))
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id: patientUserId } = await params;
    const data = await getTreatmentPlan(patientUserId);

    if (!data) return NextResponse.json({ message: 'Paciente não encontrado.' }, { status: 404 });

    return NextResponse.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar plano de tratamento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role))
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id: patientUserId } = await params;
    const body = await req.json();

    const result = await upsertTreatmentPlan({
      patientUserId,
      psychologistUserId: payload.sub,
      encounterId: body.encounterId || undefined,
      approach: body.approach,
      goals: body.goals,
      procedures: body.procedures,
      frequency: body.frequency,
      estimatedDuration: body.estimatedDuration,
      medications: body.medications,
      contraindications: body.contraindications,
      notes: body.notes,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao guardar plano de tratamento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
