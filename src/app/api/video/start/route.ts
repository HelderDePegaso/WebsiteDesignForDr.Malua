import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { markQuickCallVideoStarted, markVideoSessionStarted, VideoSessionError } from '@/lib/video/videoSessionService';
import { CALL_ACCESS_COOKIE } from '@/lib/video/callAccessService';
import { UserRole } from '@prisma/client';

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    const callAccessToken = req.cookies.get(CALL_ACCESS_COOKIE)?.value;
    if (!token && !callAccessToken) {
      return NextResponse.json(
        { success: false, message: 'Não autenticado.' },
        { status: 401, headers: privateHeaders },
      );
    }

    const payload = token ? await verifyAuthToken(token) : null;
    if (token && !payload?.sub) {
      return NextResponse.json(
        { success: false, message: 'Sessão inválida ou expirada.' },
        { status: 401, headers: privateHeaders },
      );
    }

    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || (typeof body.sessionId !== 'string' && typeof body.quickCallId !== 'string')
      || Boolean(body.sessionId) === Boolean(body.quickCallId)) {
      return NextResponse.json(
        { success: false, message: 'O ID da sessão é obrigatório.' },
        { status: 400, headers: privateHeaders },
      );
    }

    const user = {
      id: payload?.sub || '',
      role: payload?.role || UserRole.PATIENT,
      fullName: payload?.fullName || 'Paciente',
      callAccessToken,
    };
    if (body.sessionId) await markVideoSessionStarted(body.sessionId, user);
    else await markQuickCallVideoStarted(body.quickCallId, user);

    return NextResponse.json({ success: true }, { headers: privateHeaders });
  } catch (error: unknown) {
    const status = error instanceof VideoSessionError
      ? error.statusCode
      : error instanceof SyntaxError ? 400 : 500;
    if (status >= 500) console.error('[API /api/video/start] Erro:', error);
    const message = status >= 500
      ? 'Erro interno ao registar o início da videochamada.'
      : error instanceof Error ? error.message : 'Pedido inválido.';
    return NextResponse.json(
      { success: false, message },
      { status, headers: privateHeaders },
    );
  }
}
