import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { CallAccessError, createCallInvite } from '@/lib/video/callAccessService';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const token = await getAuthCookie();
  if (!token) return NextResponse.json({ success: false, message: 'Não autenticado.' }, { status: 401 });
  const user = await verifyAuthToken(token);
  if (!user || !hasClinicalAccess(user.role)) {
    return NextResponse.json({ success: false, message: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const invite = await createCallInvite({
      creatorUserId: user.sub,
      creatorRole: user.role,
      sessionId: (await params).id,
    });
    return NextResponse.json({
      success: true,
      data: {
        ...invite,
        url: new URL(`/convite/${invite.token}`, req.nextUrl.origin).toString(),
      },
    }, { headers: { 'Cache-Control': 'no-store, private' } });
  } catch (error: unknown) {
    const status = error instanceof CallAccessError ? error.statusCode : 500;
    if (status >= 500) console.error('[API session invite] Error:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof CallAccessError ? error.message : 'Erro ao criar convite.',
    }, { status });
  }
}
