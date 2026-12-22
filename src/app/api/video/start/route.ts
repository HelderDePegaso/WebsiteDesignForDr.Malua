import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { markVideoSessionStarted, VideoSessionError } from '@/lib/video/videoSessionService';

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Não autenticado.' },
        { status: 401, headers: privateHeaders },
      );
    }

    const payload = await verifyAuthToken(token);
    if (!payload?.sub) {
      return NextResponse.json(
        { success: false, message: 'Sessão inválida ou expirada.' },
        { status: 401, headers: privateHeaders },
      );
    }

    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || typeof body.sessionId !== 'string' || !body.sessionId.trim()) {
      return NextResponse.json(
        { success: false, message: 'O ID da sessão é obrigatório.' },
        { status: 400, headers: privateHeaders },
      );
    }

    await markVideoSessionStarted(body.sessionId, {
      id: payload.sub,
      role: payload.role,
      fullName: payload.fullName || 'Utilizador',
    });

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
