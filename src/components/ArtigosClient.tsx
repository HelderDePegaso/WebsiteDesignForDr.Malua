"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Clock, ArrowRight, X } from "lucide-react";
import { ARTIGOS, CATEGORIAS, type Artigo } from "@/lib/artigos";

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

export default function ArtigosClient({ destaque }: { destaque: Artigo | undefined }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Todos");

  const filtered = useMemo(() =>
    ARTIGOS.filter((a) => {
      const matchCat = cat === "Todos" || a.categoria === cat;
      const q = query.toLowerCase();
      return matchCat && (!q || a.titulo.toLowerCase().includes(q) || a.resumo.toLowerCase().includes(q) || a.categoria.toLowerCase().includes(q));
    }), [query, cat]);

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
              <button key={c} onClick={() => setCat(c)} className={`shrink-0 text-xs tracking-wider px-4 py-2 transition-colors duration-150 ${cat === c ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 md:px-12 py-16">
        {/* Featured */}
        {noFilters && destaque && (
          <div className="mb-16">
            <div className="text-xs tracking-widest uppercase text-[var(--muted-foreground)] mb-5">Artigo em destaque</div>
            <Link href={`/artigos/${destaque.slug}`} className="group grid grid-cols-1 md:grid-cols-2 border border-[var(--border)] hover:border-[var(--primary)] transition-colors duration-200">
              <div className="relative aspect-[4/3] md:aspect-auto min-h-64 overflow-hidden bg-[var(--secondary)]">
                <Image src={`https://images.unsplash.com/photo-${destaque.imagemId}?w=800&h=600&fit=crop&auto=format`} alt={destaque.titulo} fill className="object-cover group-hover:scale-[1.02] transition-transform duration-500" />
              </div>
              <div className="p-8 md:p-12 flex flex-col justify-between bg-[var(--card)]">
                <div>
                  <span className="text-xs tracking-widest uppercase text-[var(--accent)]">{destaque.categoria}</span>
                  <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-4 leading-tight">{destaque.titulo}</h2>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{destaque.resumo}</p>
                </div>
                <div className="mt-8 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
                    <span>{formatDate(destaque.data)}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1"><Clock size={11} /> {destaque.tempoLeitura} min</span>
                  </div>
                  <span className="flex items-center gap-1 text-sm text-[var(--primary)] font-medium">Ler artigo <ArrowRight size={14} /></span>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* Filter info */}
        {!noFilters && (
          <div className="mb-8 flex items-center gap-3">
            <span className="text-sm text-[var(--muted-foreground)]">
              {filtered.length} {filtered.length === 1 ? "artigo encontrado" : "artigos encontrados"}
              {query && <> para &ldquo;<span className="text-[var(--foreground)]">{query}</span>&rdquo;</>}
              {cat !== "Todos" && <> em <span className="text-[var(--foreground)]">{cat}</span></>}
            </span>
            <button onClick={() => { setQuery(""); setCat("Todos"); }} className="text-xs text-[var(--accent)] hover:underline">Limpar filtros</button>
          </div>
        )}

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--primary)] mb-3">Nenhum artigo encontrado.</div>
            <p className="text-sm text-[var(--muted-foreground)]">Tente pesquisar por outro termo ou selecione uma categoria diferente.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--border)]">
            {filtered.filter((a) => !(a.slug === destaque?.slug && noFilters)).map((artigo) => (
              <Link key={artigo.slug} href={`/artigos/${artigo.slug}`} className="group bg-[var(--card)] flex flex-col hover:bg-[var(--secondary)] transition-colors duration-200">
                <div className="relative aspect-video overflow-hidden bg-[var(--secondary)]">
                  <Image src={`https://images.unsplash.com/photo-${artigo.imagemId}?w=600&h=340&fit=crop&auto=format`} alt={artigo.titulo} fill className="object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <span className="text-[10px] tracking-widest uppercase text-[var(--accent)] mb-2">{artigo.categoria}</span>
                  <h3 className="font-[family-name:var(--font-fraunces)] font-normal text-xl text-[var(--primary)] leading-tight mb-3 flex-1">{artigo.titulo}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed line-clamp-2 mb-5">{artigo.resumo}</p>
                  <div className="flex items-center justify-between pt-4 border-t border-[var(--border)] mt-auto">
                    <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <Clock size={11} /> {artigo.tempoLeitura} min · {formatDate(artigo.data)}
                    </div>
                    <ArrowRight size={14} className="text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors duration-200" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Newsletter */}
        <div className="mt-20 bg-[var(--primary)] text-[var(--primary-foreground)] p-10 md:p-14 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="font-[family-name:var(--font-fraunces)] font-light text-3xl mb-3">Receba os novos artigos em primeira mão.</h3>
            <p className="text-white/65 text-sm leading-relaxed">Uma newsletter mensal com artigos, recursos e reflexões sobre saúde mental. Sem spam.</p>
          </div>
          <form onSubmit={(e) => e.preventDefault()} className="flex flex-col sm:flex-row gap-3">
            <input type="email" placeholder="o.seu@email.com" className="flex-1 bg-white/10 border border-white/20 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[var(--accent)]" />
            <button type="submit" className="bg-[var(--accent)] text-white px-6 py-3 text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap">Subscrever</button>
          </form>
        </div>
      </div>
    </div>
  );
}
