import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { getOrCreateCallEncounter } from '@/lib/services/callEncounterService';
import { VideoSessionError } from '@/lib/video/videoSessionService';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_req: NextRequest, { params }: RouteParams) {
  const token = await getAuthCookie();
  if (!token) return NextResponse.json({ success: false, message: 'Não autenticado.' }, { status: 401 });
  const user = await verifyAuthToken(token);
  if (!user || !hasClinicalAccess(user.role)) return NextResponse.json({ success: false, message: 'Acesso negado.' }, { status: 403 });

  try {
    const encounter = await getOrCreateCallEncounter({
      clinicianId: user.sub,
      clinicianRole: user.role,
      quickCallId: (await params).id,
    });
    return NextResponse.json({ success: true, data: encounter });
  } catch (error: unknown) {
    const status = error instanceof VideoSessionError ? error.statusCode : 500;
    if (status >= 500) console.error('[API quick-call encounter] Error:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof VideoSessionError ? error.message : 'Erro ao criar processo clínico.',
    }, { status });
  }
}
