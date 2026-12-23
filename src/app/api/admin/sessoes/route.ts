import { NextRequest, NextResponse } from 'next/server';
import { getSessions, SessionFilterQuery } from '@/lib/services/sessionService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { SessionStatus, SessionModality, UserRole } from '@prisma/client';
import { hasClinicalAccess } from '@/lib/auth/permissions';

export async function GET(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) {
      return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    }

    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) {
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });
    }

    const { searchParams } = req.nextUrl;
    const todayOnlyParam = searchParams.get('todayOnly');
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const statusParam = searchParams.get('status') as SessionStatus | null;
    const modalityParam = searchParams.get('modality') as SessionModality | 'ALL' | null;
    const search = searchParams.get('search') || undefined;

    const filters: SessionFilterQuery = {
      todayOnly: todayOnlyParam === 'true',
      startDate,
      endDate,
      status: statusParam || undefined,
      modality: modalityParam || undefined,
      search,
      ...(payload.role === UserRole.PSYCHOLOGIST ? { psychologistUserId: payload.sub } : {}),
    };

    const sessions = await getSessions(filters);
    return NextResponse.json({ success: true, data: sessions });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro interno ao obter sessões';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
