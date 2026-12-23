import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';

export async function GET() {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const articles = await prisma.article.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: articles });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao obter artigos';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const { title, subtitle, category, slug, readTimeMin, imageUrl, summary, content, isFeatured, isPublished } = body;

    if (!title?.trim()) {
      return NextResponse.json({ message: 'O título do artigo é obrigatório.' }, { status: 400 });
    }

    if (!category?.trim()) {
      return NextResponse.json({ message: 'A categoria do artigo é obrigatória.' }, { status: 400 });
    }

    // Auto-generate slug if missing
    const finalSlug = (slug?.trim() || title.trim().toLowerCase())
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // Check slug uniqueness
    const existing = await prisma.article.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json({ message: 'Já existe um artigo com este slug / título.' }, { status: 400 });
    }

    const readTime = readTimeMin !== undefined && readTimeMin !== '' ? parseInt(readTimeMin, 10) : 5;

    const newArticle = await prisma.article.create({
      data: {
        title: title.trim(),
        subtitle: subtitle?.trim() || null,
        category: category.trim(),
        slug: finalSlug,
        readTimeMin: isNaN(readTime) ? 5 : readTime,
        imageUrl: imageUrl?.trim() || null,
        summary: summary?.trim() || '',
        content: typeof content === 'string' ? content : JSON.stringify(content || []),
        isFeatured: !!isFeatured,
        isPublished: isPublished !== undefined ? !!isPublished : true,
      },
    });

    return NextResponse.json({ success: true, data: newArticle }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar artigo';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
