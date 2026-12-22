import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { endQuickCallVideoSession, endVideoSession } from '@/lib/video/videoSessionService';
import { CALL_ACCESS_COOKIE } from '@/lib/video/callAccessService';
import { UserRole } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    const callAccessToken = req.cookies.get(CALL_ACCESS_COOKIE)?.value;
    if (!token && !callAccessToken) {
      return NextResponse.json({ success: false, message: 'Não autenticado.' }, { status: 401 });
    }

    const payload = token ? await verifyAuthToken(token) : null;
    if (token && (!payload || !payload.sub)) {
      return NextResponse.json({ success: false, message: 'Sessão inválida.' }, { status: 401 });
    }

    const body = await req.json();
    const { sessionId, quickCallId } = body || {};

    if ((typeof sessionId !== 'string' && typeof quickCallId !== 'string') || Boolean(sessionId) === Boolean(quickCallId)) {
      return NextResponse.json({ success: false, message: 'Indique uma única sessão ou chamada rápida.' }, { status: 400 });
    }

    const user = {
      id: payload?.sub || '',
      role: payload?.role || UserRole.PATIENT,
      fullName: payload?.fullName || 'Paciente',
      callAccessToken,
    };
    const result = sessionId
      ? await endVideoSession(sessionId, user)
      : await endQuickCallVideoSession(quickCallId, user);

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao encerrar videochamada.';
    console.error('[API /api/video/end] Erro:', error);
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
