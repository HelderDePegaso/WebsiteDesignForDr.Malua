import { useState, useMemo } from "react";
import { Link } from "react-router";
import { Search, Clock, ArrowRight, X } from "lucide-react";
import { ARTIGOS, CATEGORIAS } from "../data/artigos";

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

export default function Artigos() {
  const [query, setQuery] = useState("");
  const [categoria, setCategoria] = useState("Todos");

  const filtered = useMemo(() => {
    return ARTIGOS.filter((a) => {
      const matchCat = categoria === "Todos" || a.categoria === categoria;
      const q = query.toLowerCase();
      const matchQuery =
        !q ||
        a.titulo.toLowerCase().includes(q) ||
        a.resumo.toLowerCase().includes(q) ||
        a.categoria.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [query, categoria]);

  const destaque = ARTIGOS.find((a) => a.destaque);

  return (
    <div className="min-h-screen bg-background">
      {/* PAGE HEADER */}
      <section className="bg-primary text-primary-foreground py-20 md:py-28">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
            <div className="md:col-span-7">
              <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Publicações</span>
              <h1 className="font-['Fraunces',serif] font-[300] text-5xl md:text-6xl mt-3 leading-[1.05]">
                Artigos sobre<br />saúde mental
              </h1>
              <p className="text-primary-foreground/70 mt-5 leading-relaxed max-w-lg">
                Reflexões clínicas, evidência científica e recursos práticos sobre psicologia, bem-estar emocional e desenvolvimento pessoal — escritos pelo Dr. José Malua.
              </p>
            </div>
            <div className="md:col-span-5">
              <div className="relative">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-foreground/40" />
                <input
                  type="text"
                  placeholder="Pesquisar artigos..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-primary-foreground/10 border border-primary-foreground/20 pl-11 pr-10 py-3 text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:outline-none focus:border-accent"
                />
                {query && (
                  <button
                    onClick={() => setQuery("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-primary-foreground/40 hover:text-primary-foreground transition-colors"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY FILTER */}
      <div className="bg-card border-b border-border sticky top-16 z-30">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="flex items-center gap-1 overflow-x-auto py-3 scrollbar-hide">
            {CATEGORIAS.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoria(cat)}
                className={`shrink-0 text-xs tracking-wider px-4 py-2 transition-colors duration-150 ${
                  categoria === cat
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 md:px-12 py-16">
        {/* FEATURED ARTICLE — only show when no filters active */}
        {!query && categoria === "Todos" && destaque && (
          <div className="mb-16">
            <div className="text-xs tracking-widest uppercase text-muted-foreground mb-5">Artigo em destaque</div>
            <Link to={`/artigos/${destaque.slug}`} className="group grid grid-cols-1 md:grid-cols-2 gap-0 border border-border hover:border-primary transition-colors duration-200">
              <div className="aspect-[4/3] md:aspect-auto overflow-hidden bg-secondary">
                <img
                  src={`https://images.unsplash.com/photo-${destaque.imagemId}?w=800&h=600&fit=crop&auto=format`}
                  alt={destaque.titulo}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                />
              </div>
              <div className="p-8 md:p-12 flex flex-col justify-between bg-card">
                <div>
                  <span className="text-xs tracking-widest uppercase text-accent">{destaque.categoria}</span>
                  <h2 className="font-['Fraunces',serif] font-[300] text-3xl md:text-4xl text-primary mt-3 mb-4 leading-[1.1]">
                    {destaque.titulo}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{destaque.resumo}</p>
                </div>
                <div className="mt-8 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{formatDate(destaque.data)}</span>
                    <span className="text-border">·</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock size={11} />
                      {destaque.tempoLeitura} min de leitura
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-sm text-primary font-medium group-hover:gap-2 transition-all duration-200">
                    Ler artigo <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* RESULTS COUNT */}
        {(query || categoria !== "Todos") && (
          <div className="mb-8 flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "artigo encontrado" : "artigos encontrados"}
              {query && <> para "<span className="text-foreground">{query}</span>"</>}
              {categoria !== "Todos" && <> em <span className="text-foreground">{categoria}</span></>}
            </span>
            <button
              onClick={() => { setQuery(""); setCategoria("Todos"); }}
              className="text-xs text-accent hover:underline"
            >
              Limpar filtros
            </button>
          </div>
        )}

        {/* ARTICLES GRID */}
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="font-['Fraunces',serif] text-3xl text-primary mb-3">Nenhum artigo encontrado.</div>
            <p className="text-sm text-muted-foreground">Tente pesquisar por outro termo ou selecione uma categoria diferente.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border">
            {filtered
              .filter((a) => !(a.slug === destaque?.slug && !query && categoria === "Todos"))
              .map((artigo) => (
                <Link
                  key={artigo.slug}
                  to={`/artigos/${artigo.slug}`}
                  className="group bg-card p-0 flex flex-col hover:bg-secondary transition-colors duration-200"
                >
                  <div className="aspect-[16/9] overflow-hidden bg-secondary">
                    <img
                      src={`https://images.unsplash.com/photo-${artigo.imagemId}?w=600&h=340&fit=crop&auto=format`}
                      alt={artigo.titulo}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <span className="text-[10px] tracking-widest uppercase text-accent mb-2">{artigo.categoria}</span>
                    <h3 className="font-['Fraunces',serif] font-[400] text-xl text-primary leading-[1.2] mb-3 flex-1">
                      {artigo.titulo}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 mb-5">{artigo.resumo}</p>
                    <div className="flex items-center justify-between pt-4 border-t border-border mt-auto">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock size={11} />
                        {artigo.tempoLeitura} min
                        <span className="text-border">·</span>
                        {formatDate(artigo.data)}
                      </div>
                      <ArrowRight size={14} className="text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-200" />
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        )}

        {/* NEWSLETTER CTA */}
        <div className="mt-20 bg-primary text-primary-foreground p-10 md:p-14 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="font-['Fraunces',serif] font-[300] text-3xl mb-3">Receba os novos artigos em primeira mão.</h3>
            <p className="text-primary-foreground/65 text-sm leading-relaxed">
              Uma newsletter mensal com artigos, recursos e reflexões sobre saúde mental. Sem spam — pode cancelar quando quiser.
            </p>
          </div>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              placeholder="o.seu@email.com"
              className="flex-1 bg-primary-foreground/10 border border-primary-foreground/20 px-4 py-3 text-sm text-primary-foreground placeholder:text-primary-foreground/40 focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="bg-accent text-accent-foreground px-6 py-3 text-sm font-medium hover:bg-accent/90 transition-colors duration-200 whitespace-nowrap"
            >
              Subscrever
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
