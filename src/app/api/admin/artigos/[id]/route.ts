import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const article = await prisma.article.findUnique({ where: { id } });
    if (!article) return NextResponse.json({ message: 'Artigo não encontrado' }, { status: 404 });

    return NextResponse.json({ success: true, data: article });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter artigo';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { title, subtitle, category, slug, readTimeMin, imageUrl, summary, content, isFeatured, isPublished } = body;

    const data: Record<string, unknown> = {};
    if (title !== undefined) data.title = title.trim();
    if (subtitle !== undefined) data.subtitle = subtitle?.trim() || null;
    if (category !== undefined) data.category = category.trim();
    if (slug !== undefined) data.slug = slug.trim();
    if (readTimeMin !== undefined) data.readTimeMin = parseInt(readTimeMin, 10);
    if (imageUrl !== undefined) data.imageUrl = imageUrl?.trim() || null;
    if (summary !== undefined) data.summary = summary?.trim() || '';
    if (content !== undefined) data.content = typeof content === 'string' ? content : JSON.stringify(content);
    if (isFeatured !== undefined) data.isFeatured = !!isFeatured;
    if (isPublished !== undefined) data.isPublished = !!isPublished;

    const updated = await prisma.article.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao atualizar artigo';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    await prisma.article.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Artigo eliminado com sucesso.' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao eliminar artigo';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
