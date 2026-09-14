import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { endVideoSession } from '@/lib/video/videoSessionService';

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) {
      return NextResponse.json({ success: false, message: 'Não autenticado.' }, { status: 401 });
    }

    const payload = await verifyAuthToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ success: false, message: 'Sessão inválida.' }, { status: 401 });
    }

    const body = await req.json();
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json({ success: false, message: 'ID da sessão obrigatório.' }, { status: 400 });
    }

    const result = await endVideoSession(sessionId, {
      id: payload.sub,
      role: payload.role,
      fullName: payload.fullName || 'Utilizador',
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao encerrar videochamada.';
    console.error('[API /api/video/end] Erro:', error);
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
