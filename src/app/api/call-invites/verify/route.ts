import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import {
  CALL_ACCESS_COOKIE,
  CALL_ACCESS_MAX_AGE_SECONDS,
  CallAccessError,
  redeemCallInvite,
} from '@/lib/video/callAccessService';

const privateHeaders = { 'Cache-Control': 'no-store, private' };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (typeof body?.token !== 'string' || typeof body?.code !== 'string'
      || (body.phone !== undefined && typeof body.phone !== 'string')) {
      return NextResponse.json(
        { success: false, message: 'Informe o código do convite e, se solicitado, o telefone.' },
        { status: 400, headers: privateHeaders },
      );
    }

    const authToken = await getAuthCookie();
    const user = authToken ? await verifyAuthToken(authToken) : null;
    const result = await redeemCallInvite({
      token: body.token,
      code: body.code,
      phone: typeof body.phone === 'string' ? body.phone : undefined,
      authenticatedUserId: user?.sub,
    });

    const response = NextResponse.json({
      success: true,
      destination: result.sessionId
        ? `/patient/sessoes/${result.sessionId}`
        : `/atendimento-online/${result.quickCallId}?kind=quick`,
    }, { headers: privateHeaders });
    response.cookies.set({
      name: CALL_ACCESS_COOKIE,
      value: result.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: CALL_ACCESS_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error: unknown) {
    const status = error instanceof CallAccessError
      ? error.statusCode
      : error instanceof SyntaxError ? 400 : 500;
    if (status >= 500) console.error('[API call invite verification] Error:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof CallAccessError ? error.message : 'Não foi possível validar o convite.',
    }, { status, headers: privateHeaders });
  }
}
