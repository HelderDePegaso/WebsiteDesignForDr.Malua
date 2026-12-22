import { NextRequest, NextResponse } from 'next/server';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { linkPatientAccount } from '@/lib/services/patientService';
import prisma from '@/lib/prisma';
import { normalizePhone } from '@/lib/auth/identifier';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const token = await getAuthCookie();
  if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

  const payload = await verifyAuthToken(token);
  if (!payload || !hasClinicalAccess(payload.role)) {
    return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });
  }

  const record = await prisma.patientRecord.findUnique({
    where: { id: (await params).id },
    select: { phone: true, accountUserId: true },
  });
  if (!record) return NextResponse.json({ message: 'Ficha de paciente não encontrada.' }, { status: 404 });
  if (record.accountUserId || !record.phone) {
    return NextResponse.json({ success: true, data: null });
  }

  const accounts = await prisma.user.findMany({
    where: { role: 'PATIENT', status: 'ACTIVE', phone: { not: null } },
    select: { id: true, fullName: true, email: true, phone: true, patientRecord: { select: { id: true } } },
  });
  const match = accounts.find((account) =>
    !account.patientRecord && account.phone && normalizePhone(account.phone) === normalizePhone(record.phone!),
  );

  return NextResponse.json({
    success: true,
    data: match ? { id: match.id, fullName: match.fullName, email: match.email } : null,
  });
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const token = await getAuthCookie();
  if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

  const payload = await verifyAuthToken(token);
  if (!payload || !hasClinicalAccess(payload.role)) {
    return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (body?.confirmLink !== true || typeof body?.userId !== 'string' || !body.userId.trim()) {
      return NextResponse.json(
        { message: 'Confirme explicitamente a associação e indique a conta do paciente.' },
        { status: 400 },
      );
    }

    const account = await linkPatientAccount((await params).id, body.userId);
    return NextResponse.json({ success: true, data: account });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao associar conta.';
    const status = message.includes('não encontrada') ? 404 : 409;
    return NextResponse.json({ success: false, message }, { status });
  }
}
