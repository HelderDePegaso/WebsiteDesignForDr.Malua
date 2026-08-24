import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Clock, Calendar, ArrowRight, Eye } from "lucide-react";
import prisma from "@/lib/prisma";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await prisma.article.findUnique({ where: { slug } });
  if (!a || !a.isPublished) return {};
  return { title: `${a.title} | Dr. José Malua`, description: a.summary };
}

function fmt(d: Date | string | null) {
  if (!d) return "N/A";
  return new Date(d).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

export default async function ArtigoPage({ params }: Props) {
  const { slug } = await params;

  const artigo = await prisma.article.findUnique({
    where: { slug },
  });

  if (!artigo || !artigo.isPublished) {
    notFound();
  }

  // Increment view count asynchronously
  try {
    await prisma.article.update({
      where: { id: artigo.id },
      data: { viewsCount: { increment: 1 } },
    });
  } catch {
    // Ignore increment failure in view
  }

  const relacionados = await prisma.article.findMany({
    where: {
      isPublished: true,
      slug: { not: slug },
    },
    take: 2,
    orderBy: { createdAt: "desc" },
  });

  let corpo: string[] = [];
  try {
    const parsed = JSON.parse(artigo.content);
    if (Array.isArray(parsed)) {
      corpo = parsed;
    } else {
      corpo = [artigo.content];
    }
  } catch {
    corpo = [artigo.content];
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Hero image */}
      <div className="relative h-64 md:h-96 bg-[var(--secondary)] overflow-hidden">
        {artigo.imageUrl ? (
          <Image
            src={artigo.imageUrl}
            alt={artigo.title}
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted-foreground)] font-mono">
            N/A
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--primary)]/70 via-[var(--primary)]/20 to-transparent" />
      </div>

      <div className="max-w-3xl mx-auto px-6 md:px-12">
        {/* Back */}
        <div className="py-6 border-b border-[var(--border)]">
          <Link
            href="/artigos"
            className="inline-flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ArrowLeft size={14} /> Todos os artigos
          </Link>
        </div>

        {/* Title */}
        <div className="py-10">
          <span className="text-[10px] tracking-widest uppercase text-[var(--accent)] font-medium">
            {artigo.category}
          </span>
          <h1 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl text-[var(--primary)] leading-tight mt-3 mb-4">
            {artigo.title}
          </h1>
          {artigo.subtitle && (
            <p className="text-lg text-[var(--muted-foreground)] leading-relaxed mb-6">
              {artigo.subtitle}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--muted-foreground)]">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 bg-[var(--primary)] text-[var(--primary-foreground)] text-[9px] flex items-center justify-center font-medium">
                JM
              </div>
              Dr. José Malua
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={12} /> {fmt(artigo.createdAt)}
            </div>
            <div className="flex items-center gap-1.5">
              <Clock size={12} /> {artigo.readTimeMin || 5} min de leitura
            </div>
            <div className="flex items-center gap-1.5">
              <Eye size={12} /> {artigo.viewsCount + 1} leituras
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="pb-16 border-b border-[var(--border)]">
          {artigo.summary && (
            <div className="border-l-2 border-[var(--accent)] pl-6 py-2 mb-10 bg-[var(--secondary)]/50">
              <p className="font-[family-name:var(--font-fraunces)] font-light italic text-lg text-[var(--foreground)] leading-relaxed">
                {artigo.summary}
              </p>
            </div>
          )}

          <div className="space-y-5">
            {corpo.map((p, i) => (
              <p key={i} className="text-base text-[var(--foreground)]/85 leading-[1.8]">
                {p}
              </p>
            ))}
          </div>

          <div className="mt-12 p-6 bg-[var(--secondary)] flex items-start gap-5 rounded-2xl">
            <div className="w-12 h-12 bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center font-[family-name:var(--font-fraunces)] text-lg shrink-0 rounded-xl">
              JM
            </div>
            <div>
              <div className="font-medium text-sm text-[var(--primary)] mb-1">Dr. José Malua</div>
              <div className="text-xs text-[var(--muted-foreground)] mb-3">
                Psicólogo Clínico, Criminal & Forense · OPP Nº 002325 · Luanda
              </div>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                Especialista em TCC, Terapia do Esquema e Perícia Judicial. Se este artigo levantou questões com que se identifica, considere agendar uma consulta.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="py-12 border-b border-[var(--border)] grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="font-[family-name:var(--font-fraunces)] font-light text-2xl text-[var(--primary)] mb-2">
              Precisa de apoio profissional?
            </h3>
            <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
              A leitura pode ser um primeiro passo. O acompanhamento clínico é o seguinte.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href="/#contacto"
              className="inline-flex items-center justify-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-sm px-6 py-3 hover:opacity-90 transition-opacity font-medium rounded-xl"
            >
              Marcar consulta <ArrowRight size={14} />
            </Link>
            <Link
              href="/artigos"
              className="inline-flex items-center justify-center gap-2 border border-[var(--border)] text-sm px-6 py-3 hover:bg-[var(--secondary)] transition-colors rounded-xl font-medium"
            >
              Mais artigos
            </Link>
          </div>
        </div>

        {/* Related */}
        {relacionados.length > 0 && (
          <div className="py-14">
            <h3 className="font-[family-name:var(--font-fraunces)] font-light text-2xl text-[var(--primary)] mb-8">
              Artigos relacionados
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relacionados.map((a) => (
                <Link
                  key={a.slug}
                  href={`/artigos/${a.slug}`}
                  className="group border border-[var(--border)] hover:border-[var(--primary)] transition-colors flex rounded-xl overflow-hidden"
                >
                  <div className="relative w-24 shrink-0 overflow-hidden bg-[var(--secondary)]">
                    {a.imageUrl ? (
                      <Image
                        src={a.imageUrl}
                        alt={a.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-[var(--muted-foreground)] font-mono">
                        N/A
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] tracking-widest uppercase text-[var(--accent)] font-semibold">
                        {a.category}
                      </span>
                      <h4 className="font-[family-name:var(--font-fraunces)] text-base text-[var(--primary)] leading-tight mt-1 line-clamp-2">
                        {a.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] mt-2">
                      <Clock size={10} /> {a.readTimeMin || 5} min
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
