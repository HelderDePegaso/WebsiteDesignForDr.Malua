import { NextRequest, NextResponse } from 'next/server';
import { getDocumentForDownload } from '@/lib/services/documentService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload) return NextResponse.json({ message: 'Token inválido' }, { status: 401 });

    const { id } = await params;
    const doc = await getDocumentForDownload(id);

    if (!doc) {
      return NextResponse.json({ message: 'Documento não encontrado.' }, { status: 404 });
    }

    return new NextResponse(doc.buffer, {
      status: 200,
      headers: {
        'Content-Type': doc.mimeType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(doc.fileName)}"`,
        'Content-Length': String(doc.sizeBytes),
        'Cache-Control': 'private, no-cache',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao descarregar documento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
