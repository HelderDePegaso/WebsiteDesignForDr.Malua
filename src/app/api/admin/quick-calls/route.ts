import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { CallAccessError, createCallInvite } from '@/lib/video/callAccessService';
import { createQuickCall } from '@/lib/video/quickCallService';

export async function POST(req: NextRequest) {
  const token = await getAuthCookie();
  if (!token) return NextResponse.json({ success: false, message: 'Não autenticado.' }, { status: 401 });
  const user = await verifyAuthToken(token);
  if (!user || !hasClinicalAccess(user.role)) {
    return NextResponse.json({ success: false, message: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (typeof body?.phone !== 'string' || !body.phone.trim()) {
      return NextResponse.json({ success: false, message: 'O telefone do paciente é obrigatório.' }, { status: 400 });
    }

    const quickCall = await createQuickCall({
      creatorUserId: user.sub,
      phone: body.phone,
      patientName: typeof body.patientName === 'string' ? body.patientName : undefined,
    });
    const invite = await createCallInvite({
      creatorUserId: user.sub,
      creatorRole: user.role,
      quickCallId: quickCall.id,
    });

    return NextResponse.json({
      success: true,
      data: {
        quickCall,
        invite: {
          ...invite,
          url: new URL(`/convite/${invite.token}`, req.nextUrl.origin).toString(),
        },
      },
    }, { status: 201, headers: { 'Cache-Control': 'no-store, private' } });
  } catch (error: unknown) {
    const status = error instanceof CallAccessError ? error.statusCode : 500;
    if (status >= 500) console.error('[API quick calls] Error:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof CallAccessError ? error.message : 'Erro ao iniciar chamada rápida.',
    }, { status });
  }
}
