import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { getOrCreateQuickCallVideoSession, getOrCreateVideoSession, VideoSessionError } from '@/lib/video/videoSessionService';
import { CALL_ACCESS_COOKIE } from '@/lib/video/callAccessService';
import { UserRole } from '@prisma/client';

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    const callAccessToken = req.cookies.get(CALL_ACCESS_COOKIE)?.value;
    if (!token && !callAccessToken) {
      return NextResponse.json(
        { success: false, message: 'Não autenticado. Por favor, inicie sessão.' },
        { status: 401, headers: privateHeaders },
      );
    }

    const payload = token ? await verifyAuthToken(token) : null;
    if (token && (!payload || !payload.sub)) {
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
    const videoData = body.sessionId
      ? await getOrCreateVideoSession(body.sessionId, user)
      : await getOrCreateQuickCallVideoSession(body.quickCallId, user);

    return NextResponse.json({
      success: true,
      data: videoData,
    }, { headers: privateHeaders });
  } catch (error: unknown) {
    const status = error instanceof VideoSessionError
      ? error.statusCode
      : error instanceof SyntaxError ? 400 : 500;
    if (status >= 500) console.error('[API /api/video/token] Erro:', error);
    const message = status >= 500
      ? 'Erro interno ao preparar a videochamada.'
      : error instanceof Error ? error.message : 'Pedido inválido.';
    return NextResponse.json(
      { success: false, message },
      { status, headers: privateHeaders },
    );
  }
}
