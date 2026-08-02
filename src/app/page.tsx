import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calendar, Heart, Brain, Users, Shield, Scale, Building2, CheckCircle2, MessageCircle, FileText } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import FaqAccordion from "@/components/FaqAccordion";

const SERVICES_PRICING = [
  { num: "01", name: "Consulta de Avaliação Inicial", desc: "Primeira sessão de diagnóstico e orientação clínica", duration: "60 min", price: "23.000 Kz", tag: null },
  { num: "02", name: "Consulta Individual — Adultos", desc: "Acompanhamento psicológico contínuo para adultos (TCC e Terapia do Esquema)", duration: "50 min", price: "165.500 Kz", tag: "★ Serviço Mais Solicitado" },
  { num: "03", name: "Consulta Individual — Crianças/Adolescentes", desc: "Sessões adaptadas ao desenvolvimento infanto-juvenil e orientação parental", duration: "50 min", price: "18.000 Kz", tag: null },
  { num: "04", name: "Consulta de Casal", desc: "Terapia focada na comunicação, resolução de conflitos e dinâmica conjugal", duration: "60 min", price: "24.000 Kz", tag: null },
  { num: "05", name: "Terapia Familiar", desc: "Intervenção sistémica com membros do núcleo familiar", duration: "75 min", price: "23.000 Kz", tag: null },
  { num: "06", name: "Sessão de Grupo Terapêutico", desc: "Espaço de partilha e crescimento em grupo orientado", duration: "90 min", price: "18.000 Kz", tag: null },
  { num: "07", name: "Avaliação Psicológica Completa", desc: "Diagnóstico com instrumentos psicométricos validados", duration: "Variável", price: "28.000 Kz", tag: null },
  { num: "08", name: "Relatório Psicológico / Parecer Técnico", desc: "Documento clínico para fins institucionais ou periciais legais", duration: "—", price: "22.000 Kz", tag: null },
  { num: "09", name: "Consulta Online", desc: "Sessão individual via plataforma digital segura (para todo o país e diáspora)", duration: "50 min", price: "20.000 Kz", tag: null },
  { num: "10", name: "Acompanhamento Psicológico Empresarial", desc: "Suporte psicológico organizacional e programas de saúde mental", duration: "60 min", price: "160.000 Kz", tag: null },
];

const SPECIALTY_PILLARS = [
  {
    icon: Brain,
    title: "Psicologia Clínica & Terapia do Esquema",
    desc: "Trabalho profundo com padrões emocionais enraizados desde a infância que governam relações, escolhas e sofrimento na vida adulta.",
  },
  {
    icon: Scale,
    title: "Psicologia Criminal, Jurídica & Forense",
    desc: "Perícia judicial em colaboração com tribunais, pareceres técnicos, laudos periciais e intervenção em casos de violência doméstica e de género.",
  },
  {
    icon: Building2,
    title: "Saúde Mental Comunitária & Educação",
    desc: "Programas dirigidos a famílias, escolas, igrejas e instituições angolanas. Educação parental, prevenção da violência e mediação de conflitos.",
  },
  {
    icon: Shield,
    title: "Dependências, Crises & Comportamento",
    desc: "Acompanhamento em dependências comportamentais e químicas, crises psicológicas agudas e quadros de sofrimento complexo.",
  },
];

const VALUES = [
  { title: "Ética", desc: "Em cada decisão, documento e relação profissional." },
  { title: "Humanização", desc: "Cada pessoa merece ser vista na sua complexidade e dignidade." },
  { title: "Justiça Social", desc: "A saúde mental é também uma questão de direitos fundamentais." },
  { title: "Rigor Científico", desc: "Ajudar bem exige conhecimento atualizado e fundamentado." },
  { title: "Empatia", desc: "Sem ela, a técnica perde o seu propósito." },
  { title: "Integridade", desc: "Confiança cultivada com consistência técnica e moral." },
];

export default function Home() {
  return (
    <>
      {/* ── HERO ── */}
      <section className="min-h-[calc(100vh-4rem)] grid grid-cols-1 md:grid-cols-2">
        <div className="flex flex-col justify-center px-8 md:px-16 lg:px-24 py-20 md:py-0">
          <div className="flex items-center gap-2 mb-6">
            <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">MALUAPSI · Luanda, Angola</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--primary)]/10 text-[var(--primary)] font-mono font-bold">OPP Nº 002325</span>
          </div>
          <h1 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl lg:text-6xl leading-[1.08] text-[var(--primary)] mb-6">
            Compreender o comportamento humano<br />
            <em className="not-italic text-[var(--accent)]">é encontrar o caminho para o que pode ser melhor.</em>
          </h1>
          <p className="text-base md:text-lg text-[var(--muted-foreground)] leading-relaxed max-w-lg mb-8">
            <b>Dr. José Domingos Malua</b> — Psicólogo Clínico, Criminal, Jurídico e Forense. Terapeuta do Esquema, Perito Judicial e Consultor em Saúde Mental em Luanda.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mb-12">
            <a href="#contacto" className="inline-flex items-center justify-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] px-7 py-3.5 text-sm font-medium hover:opacity-90 transition-opacity shadow-md">
              Marcar Consulta <ArrowRight size={16} />
            </a>
            <a href="https://wa.me/244956042037" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 border border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-sm font-medium px-6 py-3.5 hover:bg-emerald-500/20 transition-colors">
              <MessageCircle size={16} /> WhatsApp: +244 956 042 037
            </a>
          </div>

          <div className="pt-6 border-t border-[var(--border)] grid grid-cols-3 gap-4">
            {[
              { val: "OPP 002325", label: "Cédula Profissional" },
              { val: "Luanda", label: "Atendimento Presencial & Online" },
              { val: "Forenses & Clínicas", label: "Avaliações Especializadas" }
            ].map((s) => (
              <div key={s.label}>
                <div className="font-[family-name:var(--font-fraunces)] text-lg md:text-xl text-[var(--primary)] font-bold">{s.val}</div>
                <div className="text-xs text-[var(--muted-foreground)] mt-0.5 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative hidden md:block bg-[var(--secondary)] overflow-hidden">
          <Image
            src="/imagem-2.jpeg"
            alt="Dr. José Domingos Malua - Psicólogo Clínico e Perito Judicial"
            fill
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--primary)]/60 via-transparent to-transparent" />
          <div className="absolute bottom-10 left-10 right-10 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md p-6 border border-[var(--border)] rounded-2xl shadow-xl">
            <div className="flex items-center gap-3 mb-2">
              <Calendar size={16} className="text-[var(--accent)]" />
              <span className="text-xs tracking-widest uppercase text-[var(--muted-foreground)] font-semibold">Consultório em Luanda · Angola</span>
            </div>
            <p className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--primary)] font-semibold">Dr. José Domingos Malua</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">Consultas Presenciais em Luanda & Videoconsulta Online para todo o país e Diáspora.</p>
          </div>
        </div>
      </section>

      {/* ── SOBRE ── */}
      <section id="sobre" className="py-24 md:py-32 bg-[var(--card)] border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-center">
            <div className="md:col-span-5 relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[var(--secondary)] shadow-xl border border-[var(--border)]">
                <Image
                  src="/imagem-1.jpeg"
                  alt="Dr. José Domingos Malua em consulta"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-5 -right-5 bg-[var(--primary)] text-[var(--primary-foreground)] p-5 rounded-2xl shadow-lg hidden md:block border border-[var(--border)]">
                <div className="font-[family-name:var(--font-fraunces)] text-2xl font-bold">OPP Nº 002325</div>
                <div className="text-xs leading-tight mt-0.5 text-white/80">Ordem dos Psicólogos<br />Perito Judicial</div>
              </div>
            </div>

            <div className="md:col-span-7">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">Sobre mim</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl lg:text-5xl text-[var(--primary)] mt-3 mb-6 leading-tight">
                Por detrás de cada comportamento existe uma história.
              </h2>

              <blockquote className="border-l-4 border-[var(--accent)] pl-4 italic text-sm text-[var(--foreground)] mb-6">
                &ldquo;Cresci a observar pessoas. A perceber que por detrás de cada comportamento existe uma história, e que por detrás de cada história existe um ser humano que merece ser compreendido, não julgado.&rdquo;
              </blockquote>

              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed mb-4">
                Sou o <b>Dr. José Domingos Malua</b>, psicólogo clínico, criminal, jurídico e forense, sediado em Luanda, Angola. Ao longo da minha trajetória profissional, tenho dedicado o meu trabalho a ajudar pessoas a compreenderem-se, a curarem-se e a relacionarem-se de forma mais saudável consigo mesmas, com as suas famílias e com a sociedade.
              </p>

              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed mb-6">
                A minha prática clínica apoia-se na <b>Terapia do Esquema</b> e na <b>Terapia Cognitivo-Comportamental (TCC)</b> para trabalhar padrões emocionais enraizados desde a infância. Além disso, como <b>perito judicial</b>, colaboro regularmente com tribunais na avaliação psicológica forense de arguidos, vítimas e menores.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                {[
                  "Psicólogo Clínico, Criminal & Forense",
                  "Terapeuta do Esquema & TCC",
                  "Perito Judicial em Tribunais",
                  "Consultor de Saúde Mental Comunitária",
                  "Intervenção em Violência Doméstica & Género",
                  "Educação Parental & Proteção da Criança"
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span className="text-xs font-medium text-[var(--foreground)]">{item}</span>
                  </div>
                ))}
              </div>

              <a href="#contacto" className="inline-flex items-center gap-2 text-[var(--primary)] text-sm font-semibold border-b-2 border-[var(--primary)] pb-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors">
                Agendar uma consulta com o Dr. Malua <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── PILARES DE ATUAÇÃO ── */}
      <section id="servicos" className="py-24 md:py-32 bg-[var(--background)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-16 items-end">
            <div className="md:col-span-6">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">Áreas de Especialização</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 leading-tight">Pilares da Prática Clínica</h2>
            </div>
            <div className="md:col-span-6">
              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                Uma formação enraizada na ciência e construída na prática clínica e jurídica em Angola. Intervenções rigorosas, humanizadas e culturalmente adaptadas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SPECIALTY_PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 hover:border-[var(--primary)]/50 transition-all shadow-xs">
                  <div className="w-12 h-12 rounded-xl bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center mb-6">
                    <Icon size={24} />
                  </div>
                  <h3 className="font-[family-name:var(--font-fraunces)] text-xl font-bold text-[var(--primary)] mb-3">{p.title}</h3>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── TABELA DE SERVIÇOS E PREÇOS 2025 ── */}
      <section id="precos" className="py-24 md:py-32 bg-[var(--card)] border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">MALUAPSI · Tabela Oficial 2025</span>
            <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-4">
              Tabela de Serviços e Preços (Kz)
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              Todos os valores expressos em Kwanzas (Kz). Confidencialidade e sigilo profissional garantidos em todos os serviços.
            </p>
          </div>

          <div className="bg-[var(--background)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-md">
            <div className="divide-y divide-[var(--border)]">
              {SERVICES_PRICING.map((item) => (
                <div key={item.num} className="p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-[var(--secondary)]/30 transition-colors">
                  <div className="flex items-start gap-4">
                    <span className="text-xs font-mono font-bold text-[var(--accent)] bg-[var(--primary)]/5 px-2.5 py-1 rounded-md">
                      {item.num}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[var(--foreground)]">{item.name}</h3>
                        {item.tag && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300">
                            {item.tag}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{item.desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 self-end md:self-auto shrink-0 border-t md:border-t-0 border-[var(--border)] pt-3 md:pt-0 w-full md:w-auto justify-between md:justify-end">
                    <span className="text-xs font-mono text-[var(--muted-foreground)] bg-[var(--card)] px-3 py-1 rounded-lg border border-[var(--border)]">
                      {item.duration}
                    </span>
                    <span className="text-base font-serif font-bold text-[var(--primary)]">
                      {item.price}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 p-4 rounded-xl bg-[var(--secondary)] border border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--muted-foreground)]">
            <p>• Preços sujeitos a atualização. Pacotes especiais disponíveis mediante consulta prévia.</p>
            <a href="#contacto" className="font-semibold text-[var(--primary)] hover:underline shrink-0">
              Solicitar Orçamento / Informações →
            </a>
          </div>
        </div>
      </section>

      {/* ── VALORES ── */}
      <section className="py-24 md:py-32 bg-[var(--primary)] text-[var(--primary-foreground)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="max-w-2xl mb-16">
            <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">Princípios de Atuação</span>
            <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl mt-3 leading-tight">
              Valores que Orientam o Trabalho do Dr. Malua
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VALUES.map((v) => (
              <div key={v.title} className="border border-white/15 rounded-2xl p-6 hover:bg-white/5 transition-colors">
                <h3 className="font-serif font-bold text-lg text-white mb-2">{v.title}</h3>
                <p className="text-xs text-white/70 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20 bg-[var(--background)]">
        <div className="max-w-3xl mx-auto px-6 md:px-12">
          <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mb-10 text-center">Perguntas frequentes</h2>
          <FaqAccordion />
        </div>
      </section>

      {/* ── CONTACTO ── */}
      <section id="contacto" className="py-24 md:py-32 bg-[var(--card)] border-t border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16">
            <div className="md:col-span-5">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">Contacto Directo</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-6 leading-tight">Agende a sua consulta em Luanda ou Online</h2>
              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed mb-6">
                Envie uma mensagem. Atendimento confidencial e personalizado para adultos, casais, famílias e apoio jurídico.
              </p>

              <div className="space-y-4 mb-8">
                <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div className="text-xs font-bold text-[var(--primary)] mb-1">WhatsApp & Telemóvel</div>
                  <a href="https://wa.me/244956042037" target="_blank" rel="noopener noreferrer" className="text-sm font-mono font-bold text-emerald-600 hover:underline">
                    +244 956 042 037
                  </a>
                </div>

                <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                  <div className="text-xs font-bold text-[var(--primary)] mb-1">E-mails Oficiais</div>
                  <p className="text-xs font-mono text-[var(--foreground)]">info.geral@maluapsi.com</p>
                  <p className="text-xs font-mono text-[var(--muted-foreground)]">malua989@gmail.com</p>
                </div>
              </div>
            </div>
            <div className="md:col-span-7"><ContactForm /></div>
          </div>
        </div>
      </section>
    </>
  );
}
