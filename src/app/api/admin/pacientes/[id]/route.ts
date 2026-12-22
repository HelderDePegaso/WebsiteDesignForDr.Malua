import { NextRequest, NextResponse } from 'next/server';
import { getPatientById } from '@/lib/services/patientService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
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

    const { id } = await params;
    const patient = await getPatientById(id);

    if (!patient) {
      return NextResponse.json({ message: 'Paciente não encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: patient });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar paciente';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
