import { NextRequest, NextResponse } from 'next/server';
import { resolvePatientSessionAccess } from '@/lib/auth/patientPortal';
import { getPatientSessionDetails, PatientPortalError } from '@/lib/services/patientPortalService';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const access = await resolvePatientSessionAccess(req);
    const data = await getPatientSessionDetails({ sessionId: (await params).id, ...access });
    return NextResponse.json({ success: true, data }, { headers: privateHeaders });
  } catch (error: unknown) {
    const status = error instanceof PatientPortalError ? error.statusCode : 500;
    if (status >= 500) console.error('[API patient session details] Error:', error);
    return NextResponse.json(
      { success: false, message: error instanceof PatientPortalError ? error.message : 'Erro ao carregar a sessão.' },
      { status, headers: privateHeaders },
    );
  }
}
