import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { getOrCreateVideoSession } from '@/lib/video/videoSessionService';

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) {
      return NextResponse.json({ success: false, message: 'Não autenticado. Por favor, inicie sessão.' }, { status: 401 });
    }

    const payload = await verifyAuthToken(token);
    if (!payload || !payload.sub) {
      return NextResponse.json({ success: false, message: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    const body = await req.json();
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json({ success: false, message: 'O ID da sessão é obrigatório.' }, { status: 400 });
    }

    const videoData = await getOrCreateVideoSession(sessionId, {
      id: payload.sub,
      role: payload.role,
      fullName: payload.fullName || 'Utilizador',
    });

    return NextResponse.json({
      success: true,
      data: videoData,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao preparar videochamada.';
    console.error('[API /api/video/token] Erro:', error);
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
