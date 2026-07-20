import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calendar, Heart, Brain, Users, Shield, Star } from "lucide-react";
import ContactForm from "@/components/ContactForm";
import FaqAccordion from "@/components/FaqAccordion";

const SERVICES = [
  { icon: Brain, title: "Psicoterapia Individual", desc: "Acompanhamento personalizado para adultos que enfrentam ansiedade, depressão, luto, traumas ou crises existenciais. Sessões de 50 minutos, presenciais ou online.", tag: "Mais Procurado" },
  { icon: Users, title: "Terapia de Casal", desc: "Espaço seguro para casais explorarem padrões relacionais, melhorarem a comunicação e reconectarem-se com a sua intimidade.", tag: null },
  { icon: Heart, title: "Psicologia Infantil e Juvenil", desc: "Intervenção especializada em crianças e adolescentes com dificuldades emocionais, comportamentais ou de aprendizagem.", tag: null },
  { icon: Shield, title: "Avaliação Psicológica", desc: "Avaliações clínicas e periciais com instrumentos validados para diagnóstico diferencial, orientação vocacional e contextos legais.", tag: null },
];

const TESTIMONIALS = [
  { name: "Ana Rodrigues", role: "Professora, 38 anos", text: "O Dr. José Malua criou um espaço onde me senti verdadeiramente ouvida pela primeira vez. A sua abordagem gentil mas direta transformou a minha relação comigo mesma." },
  { name: "Miguel Ferreira", role: "Engenheiro, 45 anos", text: "Cheguei cético e saí convicto. As ferramentas que aprendi em terapia mudaram a forma como lido com o stress profissional e as relações familiares." },
  { name: "Sofia Lopes", role: "Estudante universitária, 22 anos", text: "Num período muito difícil da minha vida, o Dr. Malua foi uma âncora. A terapia não resolveu tudo, mas deu-me os recursos para me reerguer." },
];

const STEPS = [
  { num: "01", title: "Acolhimento", desc: "A primeira sessão é um espaço de escuta sem julgamentos, onde compreendemos juntos o que te trouxe até aqui." },
  { num: "02", title: "Avaliação", desc: "Formulamos uma compreensão clara do que está a acontecer, identificando padrões e recursos pessoais." },
  { num: "03", title: "Intervenção", desc: "Trabalhamos com técnicas da TCC, ACT e Mindfulness, adaptadas ao teu ritmo." },
  { num: "04", title: "Autonomia", desc: "O objetivo final é que saias da terapia com ferramentas para viver com mais clareza, liberdade e bem-estar." },
];

export default function Home() {
  return (
    <>
      {/* ── HERO ── */}
      <section className="min-h-[calc(100vh-4rem)] grid grid-cols-1 md:grid-cols-2">
        <div className="flex flex-col justify-center px-8 md:px-16 lg:px-24 py-20 md:py-0">
          <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium mb-6">Psicologia · Lisboa</span>
          <h1 className="font-[family-name:var(--font-fraunces)] font-light text-5xl md:text-6xl lg:text-7xl leading-[1.05] text-[var(--primary)] mb-6">
            A saúde mental<br /><em className="not-italic text-[var(--accent)]">começa aqui.</em>
          </h1>
          <p className="text-base md:text-lg text-[var(--muted-foreground)] leading-relaxed max-w-md mb-10">
            Psicólogo clínico com 12 anos de experiência, especializado em ansiedade, depressão, trauma e desenvolvimento pessoal. Um espaço de escuta, sem julgamentos.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href="#contacto" className="inline-flex items-center justify-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] px-7 py-3 text-sm font-medium hover:opacity-90 transition-opacity">
              Marcar Primeira Consulta <ArrowRight size={16} />
            </a>
            <a href="#sobre" className="inline-flex items-center justify-center gap-2 border border-[var(--border)] text-sm font-medium px-7 py-3 hover:bg-[var(--secondary)] transition-colors">
              Conhecer o Dr. Malua
            </a>
          </div>
          <div className="mt-14 pt-8 border-t border-[var(--border)] grid grid-cols-3 gap-4">
            {[{ val: "12+", label: "Anos de Experiência" }, { val: "800+", label: "Pacientes Acompanhados" }, { val: "98%", label: "Taxa de Satisfação" }].map((s) => (
              <div key={s.label}>
                <div className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--primary)]">{s.val}</div>
                <div className="text-xs text-[var(--muted-foreground)] mt-0.5 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative hidden md:block bg-[var(--secondary)] overflow-hidden">
          <Image src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=900&h=1100&fit=crop&auto=format" alt="Psicólogo clínico em consultório" fill className="object-cover object-center" priority />
          <div className="absolute inset-0 bg-[var(--primary)]/10" />
          <div className="absolute bottom-10 left-10 right-10 bg-white/90 backdrop-blur-sm p-5 border border-[var(--border)]">
            <div className="flex items-center gap-3 mb-2">
              <Calendar size={16} className="text-[var(--accent)]" />
              <span className="text-xs tracking-widest uppercase text-[var(--muted-foreground)]">Próxima disponibilidade</span>
            </div>
            <p className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--primary)]">Esta semana · Presencial & Online</p>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">Lisboa, Avenida da Liberdade 210, 3º andar</p>
          </div>
        </div>
      </section>

      {/* ── SOBRE ── */}
      <section id="sobre" className="py-24 md:py-32 bg-[var(--card)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-center">
            <div className="md:col-span-5 relative">
              <div className="relative aspect-[4/5] overflow-hidden bg-[var(--secondary)]">
                <Image src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=700&h=875&fit=crop&auto=format" alt="Dr. José Malua" fill className="object-cover" />
              </div>
              <div className="absolute -bottom-5 -right-5 bg-[var(--accent)] text-white p-5 hidden md:block">
                <div className="font-[family-name:var(--font-fraunces)] text-3xl">12</div>
                <div className="text-xs leading-tight mt-0.5">Anos de<br />Prática Clínica</div>
              </div>
            </div>
            <div className="md:col-span-7">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Sobre</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl text-[var(--primary)] mt-3 mb-6 leading-tight">
                Acredito que a mudança é possível para todos.
              </h2>
              <p className="text-[var(--muted-foreground)] leading-relaxed mb-4">
                Sou o Dr. José Malua, Psicólogo Clínico formado pela Universidade de Lisboa, com Mestrado em Psicologia Clínica e da Saúde e especialização em Terapia Cognitivo-Comportamental pelo Instituto Beck, na Filadélfia.
              </p>
              <p className="text-[var(--muted-foreground)] leading-relaxed mb-8">
                Ao longo de 12 anos de prática clínica, acompanhei centenas de pessoas que chegaram exaustas, perdidas ou em sofrimento — e as vi encontrar o seu caminho de volta a si mesmas.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {["Membro efetivo da Ordem dos Psicólogos Portugueses", "Certificação em EMDR", "Formação em MBCT (Mindfulness-Based Cognitive Therapy)", "Supervisor clínico credenciado"].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-[var(--accent)] mt-2 shrink-0" />
                    <span className="text-sm text-[var(--muted-foreground)] leading-tight">{item}</span>
                  </div>
                ))}
              </div>
              <a href="#contacto" className="inline-flex items-center gap-2 text-[var(--primary)] text-sm font-medium border-b border-[var(--primary)] pb-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors">
                Agendar uma conversa inicial <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── SERVIÇOS ── */}
      <section id="servicos" className="py-24 md:py-32 bg-[var(--background)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
            <div className="md:col-span-5">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Serviços</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl text-[var(--primary)] mt-3 leading-tight">Áreas de Intervenção</h2>
            </div>
            <div className="md:col-span-7 flex items-end">
              <p className="text-[var(--muted-foreground)] leading-relaxed">Cada percurso terapêutico é único. As minhas intervenções são adaptadas às necessidades específicas de cada pessoa, com rigor técnico e genuíno cuidado humano.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--border)]">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="bg-[var(--card)] p-8 md:p-10 group hover:bg-[var(--secondary)] transition-colors duration-300 relative">
                  {s.tag && <span className="absolute top-6 right-6 text-[10px] tracking-widest uppercase bg-[var(--accent)] text-white px-2 py-0.5">{s.tag}</span>}
                  <div className="w-10 h-10 bg-[var(--secondary)] group-hover:bg-white flex items-center justify-center mb-6 transition-colors duration-300">
                    <Icon size={18} className="text-[var(--primary)]" />
                  </div>
                  <h3 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--primary)] mb-3">{s.title}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── ABORDAGEM ── */}
      <section id="abordagem" className="py-24 md:py-32 bg-[var(--primary)] text-[var(--primary-foreground)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
            <div className="md:col-span-6">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Metodologia</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl mt-3 leading-tight">Como trabalhamos juntos</h2>
            </div>
            <div className="md:col-span-6 flex items-end">
              <p className="text-white/70 leading-relaxed">A terapia é um processo colaborativo. Não trago respostas prontas — ajudo-te a encontrar as tuas próprias.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-white/10">
            {STEPS.map((s) => (
              <div key={s.num} className="bg-[var(--primary)] p-8 hover:bg-white/5 transition-colors">
                <div className="font-[family-name:var(--font-fraunces)] text-5xl font-light text-[var(--accent)]/50 mb-4">{s.num}</div>
                <h3 className="font-[family-name:var(--font-fraunces)] text-xl mb-3">{s.title}</h3>
                <p className="text-sm text-white/65 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-16 pt-10 border-t border-white/15 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[{ title: "Terapia Cognitivo-Comportamental (TCC)", desc: "Abordagem de eficácia comprovada para ansiedade, depressão e fobias." }, { title: "ACT — Acceptance and Commitment Therapy", desc: "Flexibilidade psicológica e vida orientada por valores." }, { title: "EMDR", desc: "Processamento de memórias traumáticas através de estimulação bilateral." }].map((m) => (
              <div key={m.title} className="border border-white/15 p-6">
                <h4 className="font-medium text-sm mb-2">{m.title}</h4>
                <p className="text-xs text-white/60 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DEPOIMENTOS ── */}
      <section id="depoimentos" className="py-24 md:py-32 bg-[var(--background)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="mb-14">
            <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Depoimentos</span>
            <h2 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl text-[var(--primary)] mt-3 leading-tight max-w-lg">O que dizem os meus pacientes</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-[var(--card)] border border-[var(--border)] p-8">
                <div className="flex gap-0.5 mb-5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={12} className="fill-[var(--accent)] text-[var(--accent)]" />)}</div>
                <blockquote className="font-[family-name:var(--font-fraunces)] font-light italic text-lg text-[var(--foreground)] leading-relaxed mb-6">&ldquo;{t.text}&rdquo;</blockquote>
                <div className="border-t border-[var(--border)] pt-4">
                  <div className="font-medium text-sm text-[var(--primary)]">{t.name}</div>
                  <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-12 bg-[var(--secondary)] p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--primary)]">4.9 / 5.0</div>
              <div className="text-sm text-[var(--muted-foreground)] mt-1">Média de 187 avaliações verificadas · Google e Psychology Today</div>
            </div>
            <a href="#contacto" className="inline-flex items-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-sm px-6 py-3 hover:opacity-90 transition-opacity whitespace-nowrap">
              Começar o meu processo <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* ── ARTIGOS CTA ── */}
      <section className="py-16 bg-[var(--card)] border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Conhecimento</span>
            <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-2 leading-tight max-w-md">Artigos sobre saúde mental escritos pelo Dr. Malua</h2>
          </div>
          <Link href="/artigos" className="inline-flex items-center gap-2 border border-[var(--primary)] text-[var(--primary)] text-sm px-7 py-3 hover:bg-[var(--primary)] hover:text-[var(--primary-foreground)] transition-colors whitespace-nowrap">
            Ver todos os artigos <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20 bg-[var(--background)]">
        <div className="max-w-3xl mx-auto px-6 md:px-12">
          <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mb-10">Perguntas frequentes</h2>
          <FaqAccordion />
        </div>
      </section>

      {/* ── CONTACTO ── */}
      <section id="contacto" className="py-24 md:py-32 bg-[var(--card)] border-t border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16">
            <div className="md:col-span-5">
              <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-medium">Contacto</span>
              <h2 className="font-[family-name:var(--font-fraunces)] font-light text-4xl md:text-5xl text-[var(--primary)] mt-3 mb-6 leading-tight">O primeiro passo é o mais importante.</h2>
              <p className="text-[var(--muted-foreground)] leading-relaxed mb-8">Envie uma mensagem e responderei em até 24 horas. A primeira consulta tem duração de 60 minutos e serve para nos conhecermos — sem compromisso.</p>
              <div className="p-5 bg-[var(--secondary)] border-l-2 border-[var(--accent)]">
                <p className="text-sm text-[var(--primary)] font-medium mb-1">Consulta de orientação gratuita</p>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">Ofereço uma chamada de 15 minutos sem custo para percebermos se esta terapia é adequada para si.</p>
              </div>
            </div>
            <div className="md:col-span-7"><ContactForm /></div>
          </div>
        </div>
      </section>
    </>
  );
}
