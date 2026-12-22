import { NextResponse } from 'next/server';
import { requireActivePatientUserId } from '@/lib/auth/patientPortal';
import { getPatientOverview, PatientPortalError } from '@/lib/services/patientPortalService';

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function GET() {
  try {
    const userId = await requireActivePatientUserId();
    const data = await getPatientOverview(userId);
    return NextResponse.json({ success: true, data }, { headers: privateHeaders });
  } catch (error: unknown) {
    const status = error instanceof PatientPortalError ? error.statusCode : 500;
    if (status >= 500) console.error('[API patient overview] Error:', error);
    return NextResponse.json(
      { success: false, message: error instanceof PatientPortalError ? error.message : 'Erro ao carregar a área do paciente.' },
      { status, headers: privateHeaders },
    );
  }
}
