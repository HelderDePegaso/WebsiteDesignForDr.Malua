import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const articles = await prisma.article.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: articles });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter artigos públicos';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
