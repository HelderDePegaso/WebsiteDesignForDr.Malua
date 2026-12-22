import { NextRequest, NextResponse } from 'next/server';
import { resolvePatientSessionAccess } from '@/lib/auth/patientPortal';
import { PatientPortalError, updatePatientTaskStatus } from '@/lib/services/patientPortalService';

interface RouteParams {
  params: Promise<{ id: string; taskId: string }>;
}

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const body = await req.json();
    if (typeof body?.completed !== 'boolean') {
      return NextResponse.json(
        { success: false, message: 'Indique se a tarefa foi concluída.' },
        { status: 400, headers: privateHeaders },
      );
    }

    const access = await resolvePatientSessionAccess(req);
    const { id: sessionId, taskId } = await params;
    const task = await updatePatientTaskStatus({ taskId, sessionId, completed: body.completed, ...access });
    return NextResponse.json({ success: true, data: task }, { headers: privateHeaders });
  } catch (error: unknown) {
    const status = error instanceof PatientPortalError ? error.statusCode : error instanceof SyntaxError ? 400 : 500;
    if (status >= 500) console.error('[API patient task status] Error:', error);
    return NextResponse.json(
      { success: false, message: error instanceof PatientPortalError ? error.message : 'Erro ao atualizar a tarefa.' },
      { status, headers: privateHeaders },
    );
  }
}
