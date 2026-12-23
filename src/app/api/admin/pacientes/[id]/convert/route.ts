import { NextRequest, NextResponse } from 'next/server';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { convertAnonymousPatient } from '@/lib/services/patientService';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = await getAuthCookie();
  const payload = token ? await verifyAuthToken(token) : null;
  if (!payload || !hasClinicalAccess(payload.role)) {
    return NextResponse.json({ success: false, message: 'Acesso negado.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    if (typeof body?.fullName !== 'string' || typeof body?.email !== 'string'
      || (body.phone !== undefined && typeof body.phone !== 'string')) {
      return NextResponse.json({ success: false, message: 'Informe nome e e-mail válidos; o telefone é opcional.' }, { status: 400 });
    }
    const { id } = await params;
    const data = await convertAnonymousPatient({
      patientUserId: id,
      fullName: body.fullName,
      email: body.email,
      phone: typeof body.phone === 'string' ? body.phone : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Não foi possível converter o paciente.';
    const status = /não encontrado/i.test(message) ? 404
      : /já está|já é/i.test(message) ? 409
      : 400;
    return NextResponse.json({ success: false, message }, { status });
  }
}
