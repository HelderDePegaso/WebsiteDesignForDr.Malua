"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Clock, ArrowRight, X, AlertCircle, RefreshCw } from "lucide-react";
import { CATEGORIAS } from "@/lib/artigos";

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  category: string;
  readTimeMin: number;
  imageUrl: string | null;
  summary: string;
  content: string;
  isFeatured: boolean;
  isPublished: boolean;
  viewsCount: number;
  createdAt: string;
}

function formatDate(d: string | null | undefined) {
  if (!d) return "N/A";
  try {
    return new Date(d).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return "N/A";
  }
}

export default function ArtigosClient() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Todos");

  const fetchArticles = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/artigos");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || `Erro ${res.status}`);
      setArticles(json.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao carregar os artigos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const destaque = useMemo(() => {
    return articles.find((a) => a.isFeatured) || articles[0];
  }, [articles]);

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      const matchCat = cat === "Todos" || a.category.toLowerCase() === cat.toLowerCase();
      const q = query.toLowerCase();
      return (
        matchCat &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q))
      );
    });
  }, [articles, query, cat]);

  const noFilters = !query && cat === "Todos";

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Header */}
      <section className="bg-[var(--primary)] text-[var(--primary-foreground)] py-20 md:py-28">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
            <div className="md:col-span-7">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Publicações</span>
              <h1 className="font-[family-name:var(--font-fraunces)] font-light text-5xl md:text-6xl mt-3 leading-[1.05]">
                Artigos sobre<br />saúde mental
              </h1>
              <p className="text-white/70 mt-5 leading-relaxed max-w-lg">
                Reflexões clínicas, evidência científica e recursos práticos — escritos pelo Dr. José Malua.
              </p>
            </div>
            <div className="md:col-span-5">
              <div className="relative">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  placeholder="Pesquisar artigos..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 pl-11 pr-10 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[var(--accent)]"
                />
                {query && (
                  <button onClick={() => setQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category filter */}
      <div className="bg-[var(--card)] border-b border-[var(--border)] sticky top-16 z-30">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="flex items-center gap-1 overflow-x-auto py-3">
            {CATEGORIAS.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`shrink-0 text-xs tracking-wider px-4 py-2 transition-colors duration-150 cursor-pointer ${
                  cat === c
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 md:px-12 py-16">
        {/* Error State */}
        {error && (
          <div className="flex items-center justify-between gap-3 p-5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm mb-10">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-semibold">Erro ao carregar as publicações</p>
                <p className="text-xs opacity-80">{error}</p>
              </div>
            </div>
            <button
              onClick={fetchArticles}
              className="inline-flex items-center gap-1.5 text-xs font-semibold underline hover:opacity-80 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl h-80 space-y-4 p-6">
                <div className="h-40 bg-[var(--border)] rounded-xl opacity-60" />
                <div className="h-5 w-3/4 bg-[var(--border)] rounded" />
                <div className="h-3 w-full bg-[var(--border)] rounded opacity-50" />
              </div>
            ))}
          </div>
        )}

        {/* Featured Article */}
        {!loading && !error && noFilters && destaque && (
          <div className="mb-16">
            <div className="text-xs tracking-widest uppercase text-[var(--muted-foreground)] mb-5">Artigo em destaque</div>
            <Link
              href={`/artigos/${destaque.slug}`}
              className="group grid grid-cols-1 md:grid-cols-2 border border-[var(--border)] hover:border-[var(--primary)] transition-colors duration-200"
            >
              <div className="relative aspect-[4/3] md:aspect-auto min-h-64 overflow-hidden bg-[var(--secondary)]">
                {destaque.imageUrl ? (
                  <Image
                    src={destaque.imageUrl}
                    alt={destaque.title}
                    fill
                    className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted-foreground)] font-mono">
                    N/A
                  </div>
                )}
              </div>
              <div className="p-8 md:p-12 flex flex-col justify-between bg-[var(--card)]">
                <div>
                  <span className="text-xs tracking-widest uppercase text-[var(--accent)]">{destaque.category}</span>
                  <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-4 leading-tight">
                    {destaque.title}
                  </h2>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{destaque.summary}</p>
                </div>
                <div className="mt-8 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
                    <span>{formatDate(destaque.createdAt)}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> {destaque.readTimeMin || 5} min
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-sm text-[var(--primary)] font-medium">
                    Ler artigo <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* Filter info */}
        {!loading && !error && !noFilters && (
          <div className="mb-8 flex items-center gap-3">
            <span className="text-sm text-[var(--muted-foreground)]">
              {filtered.length} {filtered.length === 1 ? "artigo encontrado" : "artigos encontrados"}
              {query && (
                <>
                  {" "}para &ldquo;<span className="text-[var(--foreground)]">{query}</span>&rdquo;
                </>
              )}
              {cat !== "Todos" && (
                <>
                  {" "}em <span className="text-[var(--foreground)]">{cat}</span>
                </>
              )}
            </span>
            <button
              onClick={() => {
                setQuery("");
                setCat("Todos");
              }}
              className="text-xs text-[var(--accent)] hover:underline cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--primary)] mb-3">
              Nenhum artigo encontrado.
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              Tente pesquisar por outro termo ou selecione uma categoria diferente.
            </p>
          </div>
        ) : !loading && !error ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--border)]">
            {filtered
              .filter((a) => !(a.slug === destaque?.slug && noFilters))
              .map((artigo) => (
                <Link
                  key={artigo.slug}
                  href={`/artigos/${artigo.slug}`}
                  className="group bg-[var(--card)] flex flex-col hover:bg-[var(--secondary)] transition-colors duration-200"
                >
                  <div className="relative aspect-video overflow-hidden bg-[var(--secondary)]">
                    {artigo.imageUrl ? (
                      <Image
                        src={artigo.imageUrl}
                        alt={artigo.title}
                        fill
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted-foreground)] font-mono">
                        N/A
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <span className="text-[10px] tracking-widest uppercase text-[var(--accent)] mb-2">
                      {artigo.category}
                    </span>
                    <h3 className="font-[family-name:var(--font-fraunces)] font-normal text-xl text-[var(--primary)] leading-tight mb-3 flex-1">
                      {artigo.title}
                    </h3>
                    <p className="text-sm text-[var(--muted-foreground)] leading-relaxed line-clamp-2 mb-5">
                      {artigo.summary}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-[var(--border)] mt-auto">
                      <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                        <Clock size={11} /> {artigo.readTimeMin || 5} min · {formatDate(artigo.createdAt)}
                      </div>
                      <ArrowRight
                        size={14}
                        className="text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors duration-200"
                      />
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        ) : null}

        {/* Newsletter */}
        <div className="mt-20 bg-[var(--primary)] text-[var(--primary-foreground)] p-10 md:p-14 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="font-[family-name:var(--font-fraunces)] font-light text-3xl mb-3">
              Receba os novos artigos em primeira mão.
            </h3>
            <p className="text-white/65 text-sm leading-relaxed">
              Uma newsletter mensal com artigos, recursos e reflexões sobre saúde mental. Sem spam.
            </p>
          </div>
          <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              placeholder="o.seu@email.com"
              className="flex-1 bg-white/10 border border-white/20 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              className="bg-[var(--accent)] text-white px-6 py-3 text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              Subscrever
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
