import { NextRequest, NextResponse } from 'next/server';
import { createSessionNote } from '@/lib/services/sessionService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id } = await params;
    const body = await req.json();
    const { content } = body as { content: string };

    if (!content?.trim()) {
      return NextResponse.json({ message: 'O conteúdo da nota não pode estar vazio.' }, { status: 400 });
    }

    const note = await createSessionNote(id, payload.sub, content);
    return NextResponse.json({ success: true, data: note }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar nota clínica';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
