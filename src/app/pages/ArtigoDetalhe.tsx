import { useParams, Link, Navigate } from "react-router";
import { ArrowLeft, Clock, Calendar, ArrowRight } from "lucide-react";
import { ARTIGOS } from "../data/artigos";

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

export default function ArtigoDetalhe() {
  const { slug } = useParams<{ slug: string }>();
  const artigo = ARTIGOS.find((a) => a.slug === slug);

  if (!artigo) return <Navigate to="/artigos" replace />;

  const relacionados = ARTIGOS.filter(
    (a) => a.slug !== artigo.slug && a.categoria === artigo.categoria
  ).slice(0, 2);

  const outros = relacionados.length < 2
    ? [...relacionados, ...ARTIGOS.filter((a) => a.slug !== artigo.slug && !relacionados.includes(a)).slice(0, 2 - relacionados.length)]
    : relacionados;

  return (
    <div className="min-h-screen bg-background">
      {/* HERO IMAGE */}
      <div className="relative h-64 md:h-96 bg-secondary overflow-hidden">
        <img
          src={`https://images.unsplash.com/photo-${artigo.imagemId}?w=1400&h=600&fit=crop&auto=format`}
          alt={artigo.titulo}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-primary/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 max-w-3xl mx-auto px-6 md:px-12 pb-8 md:pb-10">
          <span className="text-[10px] tracking-widest uppercase text-accent font-medium bg-primary/50 backdrop-blur-sm px-2 py-1">
            {artigo.categoria}
          </span>
        </div>
      </div>

      {/* ARTICLE CONTENT */}
      <div className="max-w-3xl mx-auto px-6 md:px-12">
        {/* Back link */}
        <div className="py-6 border-b border-border">
          <Link
            to="/artigos"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} />
            Todos os artigos
          </Link>
        </div>

        {/* Title block */}
        <div className="py-10">
          <h1 className="font-['Fraunces',serif] font-[300] text-4xl md:text-5xl text-primary leading-[1.1] mb-4">
            {artigo.titulo}
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed mb-6">{artigo.subtitulo}</p>
          <div className="flex items-center gap-5 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 bg-primary text-primary-foreground text-[9px] flex items-center justify-center font-medium">
                JM
              </div>
              <span>Dr. José Malua</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={12} />
              {formatDate(artigo.data)}
            </div>
            <div className="flex items-center gap-1.5">
              <Clock size={12} />
              {artigo.tempoLeitura} min de leitura
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="pb-16 border-b border-border">
          {/* Resumo em destaque */}
          <div className="border-l-2 border-accent pl-6 py-2 mb-10 bg-secondary/50">
            <p className="font-['Fraunces',serif] font-[300] italic text-lg text-foreground leading-relaxed">
              {artigo.resumo}
            </p>
          </div>

          <div className="space-y-5">
            {artigo.corpo.map((paragrafo, i) => (
              <p key={i} className="text-base text-foreground/85 leading-[1.8]">
                {paragrafo}
              </p>
            ))}
          </div>

          {/* Author note */}
          <div className="mt-12 p-6 bg-secondary flex items-start gap-5">
            <div className="w-12 h-12 bg-primary text-primary-foreground flex items-center justify-center font-['Fraunces',serif] text-lg shrink-0">
              JM
            </div>
            <div>
              <div className="font-medium text-sm text-primary mb-1">Dr. José Malua</div>
              <div className="text-xs text-muted-foreground mb-3">Psicólogo Clínico · OPP nº 42.817 · Lisboa</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Especialista em Terapia Cognitivo-Comportamental, EMDR e Mindfulness. Se este artigo levantou questões com que se identifica, considere agendar uma consulta.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="py-12 border-b border-border grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="font-['Fraunces',serif] font-[300] text-2xl text-primary mb-2">
              Precisa de apoio profissional?
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              A leitura pode ser um primeiro passo. O acompanhamento clínico é o seguinte.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to="/#contacto"
              className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm px-6 py-3 hover:bg-primary/90 transition-colors duration-200"
            >
              Marcar consulta
              <ArrowRight size={14} />
            </Link>
            <Link
              to="/artigos"
              className="inline-flex items-center justify-center gap-2 border border-border text-sm px-6 py-3 hover:bg-secondary transition-colors duration-200"
            >
              Mais artigos
            </Link>
          </div>
        </div>

        {/* Related articles */}
        {outros.length > 0 && (
          <div className="py-14">
            <h3 className="font-['Fraunces',serif] font-[300] text-2xl text-primary mb-8">Artigos relacionados</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {outros.map((a) => (
                <Link
                  key={a.slug}
                  to={`/artigos/${a.slug}`}
                  className="group border border-border hover:border-primary transition-colors duration-200 flex gap-0"
                >
                  <div className="w-24 shrink-0 overflow-hidden bg-secondary">
                    <img
                      src={`https://images.unsplash.com/photo-${a.imagemId}?w=200&h=200&fit=crop&auto=format`}
                      alt={a.titulo}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] tracking-widest uppercase text-accent">{a.categoria}</span>
                      <h4 className="font-['Fraunces',serif] font-[400] text-base text-primary leading-tight mt-1">
                        {a.titulo}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                      <Clock size={10} />
                      {a.tempoLeitura} min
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
