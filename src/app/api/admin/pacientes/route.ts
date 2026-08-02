import { NextRequest, NextResponse } from 'next/server';
import { getPatients } from '@/lib/services/patientService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

export async function GET(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== 'ADMIN') return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { searchParams } = req.nextUrl;
    const search = searchParams.get('search') || undefined;
    const status = (searchParams.get('status') as 'ALL' | 'ACTIVE' | 'INACTIVE' | 'BLOCKED') || 'ALL';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '12', 10);

    const result = await getPatients({ search, status, page, limit });
    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao listar pacientes';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
