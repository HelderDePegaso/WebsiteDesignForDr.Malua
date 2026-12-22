import { NextRequest, NextResponse } from 'next/server';
import { saveDocument } from '@/lib/services/documentService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import prisma from '@/lib/prisma';
import { hasClinicalAccess } from '@/lib/auth/permissions';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { id: sessionId } = await params;

    // Verify session exists
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true, patientUserId: true },
    });

    if (!session) {
      return NextResponse.json({ message: 'Sessão não encontrada.' }, { status: 404 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ message: 'Nenhum ficheiro recebido.' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ message: 'Ficheiro demasiado grande. Máximo: 10MB.' }, { status: 413 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const doc = await saveDocument({
      patientUserId: session.patientUserId,
      sessionId,
      uploadedByUserId: payload.sub,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      buffer,
    });

    return NextResponse.json({ success: true, data: doc }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao guardar documento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
