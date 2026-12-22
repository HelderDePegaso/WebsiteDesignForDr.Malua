import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { createPatientTask, PatientPortalError } from '@/lib/services/patientPortalService';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function POST(req: NextRequest, { params }: RouteParams) {
  const token = await getAuthCookie();
  if (!token) return NextResponse.json({ success: false, message: 'Não autenticado.' }, { status: 401, headers: privateHeaders });
  const user = await verifyAuthToken(token);
  if (!user || !hasClinicalAccess(user.role)) {
    return NextResponse.json({ success: false, message: 'Acesso negado.' }, { status: 403, headers: privateHeaders });
  }

  try {
    const body = await req.json();
    if (typeof body?.title !== 'string') {
      return NextResponse.json({ success: false, message: 'O título da tarefa é obrigatório.' }, { status: 400, headers: privateHeaders });
    }
    const task = await createPatientTask({
      sessionId: (await params).id,
      clinicianId: user.sub,
      clinicianRole: user.role,
      title: body.title,
      description: typeof body.description === 'string' ? body.description : undefined,
      dueAt: typeof body.dueAt === 'string' ? body.dueAt : undefined,
    });
    return NextResponse.json({ success: true, data: task }, { status: 201, headers: privateHeaders });
  } catch (error: unknown) {
    const status = error instanceof PatientPortalError ? error.statusCode : error instanceof SyntaxError ? 400 : 500;
    if (status >= 500) console.error('[API admin session tasks] Error:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof PatientPortalError ? error.message : 'Erro ao atribuir a tarefa.',
    }, { status, headers: privateHeaders });
  }
}
