import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { deleteClinicalEvolution } from '@/lib/services/evolucaoService';
import { hasClinicalAccess } from '@/lib/auth/permissions';

interface RouteParams {
  params: Promise<{ id: string; evolutionId: string }>;
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id: patientUserId, evolutionId } = await params;
    await deleteClinicalEvolution(evolutionId, patientUserId);

    return NextResponse.json({ success: true, message: 'Evolução clínica removida com sucesso.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao eliminar evolução clínica';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
