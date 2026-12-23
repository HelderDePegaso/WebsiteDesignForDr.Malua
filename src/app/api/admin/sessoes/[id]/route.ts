import { NextRequest, NextResponse } from 'next/server';
import { getSessionById, updateSessionStatus } from '@/lib/services/sessionService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { SessionStatus, UserRole } from '@prisma/client';
import { hasClinicalAccess } from '@/lib/auth/permissions';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id } = await params;
    const session = await getSessionById(
      id,
      payload.role === UserRole.PSYCHOLOGIST ? payload.sub : undefined,
    );
    if (!session) return NextResponse.json({ message: 'Sessão não encontrada' }, { status: 404 });

    return NextResponse.json({ success: true, data: session });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro interno';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id } = await params;
    const body = await req.json();
    const { status, reason, scheduledStartAt, scheduledEndAt } = body as {
      status: SessionStatus;
      reason?: string;
      scheduledStartAt?: string | null;
      scheduledEndAt?: string | null;
    };

    if (!status || !Object.values(SessionStatus).includes(status)) {
      return NextResponse.json({ message: 'Estado de sessão inválido.' }, { status: 400 });
    }

    // TODO: Notificar o solicitante/paciente sobre a confirmação do pedido
    const updated = await updateSessionStatus(
      id,
      status,
      payload.sub,
      reason,
      scheduledStartAt,
      scheduledEndAt,
      payload.role,
    );
    return NextResponse.json({ success: true, data: { id: updated.id, status: updated.status } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro interno';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
