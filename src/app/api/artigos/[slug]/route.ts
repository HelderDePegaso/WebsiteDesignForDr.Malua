import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = await params;

    const article = await prisma.article.findUnique({
      where: { slug },
    });

    if (!article || !article.isPublished) {
      return NextResponse.json({ message: 'Artigo não encontrado' }, { status: 404 });
    }

    // Increment view count asynchronously
    await prisma.article.update({
      where: { id: article.id },
      data: { viewsCount: { increment: 1 } },
    });

    return NextResponse.json({ success: true, data: article });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter artigo';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
