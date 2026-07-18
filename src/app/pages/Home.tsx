import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight, Calendar, Heart, Brain, Users, Shield,
  Star, ChevronDown,
} from "lucide-react";

const SERVICES = [
  {
    icon: Brain,
    title: "Psicoterapia Individual",
    desc: "Acompanhamento personalizado para adultos que enfrentam ansiedade, depressão, luto, traumas ou crises existenciais. Sessões de 50 minutos, presenciais ou online.",
    tag: "Mais Procurado",
  },
  {
    icon: Users,
    title: "Terapia de Casal",
    desc: "Espaço seguro para casais explorarem padrões relacionais, melhorarem a comunicação e reconectarem-se com a sua intimidade.",
    tag: null,
  },
  {
    icon: Heart,
    title: "Psicologia Infantil e Juvenil",
    desc: "Intervenção especializada em crianças e adolescentes com dificuldades emocionais, comportamentais ou de aprendizagem.",
    tag: null,
  },
  {
    icon: Shield,
    title: "Avaliação Psicológica",
    desc: "Avaliações clínicas e periciais com instrumentos validados para diagnóstico diferencial, orientação vocacional e contextos legais.",
    tag: null,
  },
];

const TESTIMONIALS = [
  {
    name: "Ana Rodrigues",
    role: "Professora, 38 anos",
    text: "O Dr. José Malua criou um espaço onde me senti verdadeiramente ouvida pela primeira vez. A sua abordagem gentil mas direta transformou a minha relação comigo mesma.",
    rating: 5,
  },
  {
    name: "Miguel Ferreira",
    role: "Engenheiro, 45 anos",
    text: "Cheguei cético e saí convicto. As ferramentas que aprendi em terapia mudaram a forma como lido com o stress profissional e as relações familiares.",
    rating: 5,
  },
  {
    name: "Sofia Lopes",
    role: "Estudante universitária, 22 anos",
    text: "Num período muito difícil da minha vida, o Dr. Malua foi uma âncora. A terapia não resolveu tudo, mas deu-me os recursos para me reerguer.",
    rating: 5,
  },
];

const APPROACH_STEPS = [
  { num: "01", title: "Acolhimento", desc: "A primeira sessão é um espaço de escuta sem julgamentos, onde compreendemos juntos o que te trouxe até aqui." },
  { num: "02", title: "Avaliação", desc: "Formulamos uma compreensão clara do que está a acontecer, identificando padrões e recursos pessoais." },
  { num: "03", title: "Intervenção", desc: "Trabalhamos com técnicas da Terapia Cognitivo-Comportamental, ACT e Mindfulness, adaptadas ao teu ritmo." },
  { num: "04", title: "Autonomia", desc: "O objetivo final é que saias da terapia com ferramentas para viver com mais clareza, liberdade e bem-estar." },
];

const FAQS = [
  { q: "Qual é a duração e frequência das sessões?", a: "As sessões têm 50 minutos de duração. A frequência habitual é semanal, especialmente no início do processo. À medida que há progressos, pode passar para quinzenal." },
  { q: "Ofereço sessões online?", a: "Sim. Ofereço sessões presenciais no meu consultório em Lisboa e sessões por videochamada para todo o território nacional e para a diáspora portuguesa." },
  { q: "As consultas têm cobertura de seguro de saúde?", a: "Muitos seguros de saúde comparticipam as consultas de psicologia. Recomendo que verifique as condições da sua apólice. Emito recibo com o número de ordem para reembolso." },
  { q: "Como sei se preciso de psicologia ou psiquiatria?", a: "A psicologia foca-se na terapia pela palavra e mudança de padrões. A psiquiatria incide na medicação. Muitas vezes trabalham em complemento. Na dúvida, uma primeira consulta comigo pode ajudar a esclarecer." },
];

export default function Home() {
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  const [formData, setFormData] = useState({ nome: "", email: "", telefone: "", mensagem: "", servico: "" });
  const [formSent, setFormSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSent(true);
  };

  return (
    <>
      {/* ── HERO ─────────────────────────────────── */}
      <section className="min-h-[calc(100vh-4rem)] grid grid-cols-1 md:grid-cols-2">
        <div className="flex flex-col justify-center px-8 md:px-16 lg:px-24 py-20 md:py-0">
          <div className="mb-6">
            <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Psicologia · Lisboa</span>
          </div>
          <h1 className="font-['Fraunces',serif] font-[300] text-5xl md:text-6xl lg:text-7xl leading-[1.05] text-primary mb-6">
            A saúde mental<br />
            <em className="not-italic text-accent">começa aqui.</em>
          </h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-md mb-10">
            Psicólogo clínico com 12 anos de experiência, especializado em ansiedade, depressão, trauma e desenvolvimento pessoal. Um espaço de escuta, sem julgamentos.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a
              href="#contacto"
              className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-7 py-3 text-sm font-medium hover:bg-primary/90 transition-colors duration-200"
            >
              Marcar Primeira Consulta
              <ArrowRight size={16} />
            </a>
            <a
              href="#sobre"
              className="inline-flex items-center justify-center gap-2 border border-border text-sm font-medium px-7 py-3 hover:bg-secondary transition-colors duration-200"
            >
              Conhecer o Dr. Malua
            </a>
          </div>
          <div className="mt-14 pt-8 border-t border-border grid grid-cols-3 gap-4">
            {[
              { val: "12+", label: "Anos de Experiência" },
              { val: "800+", label: "Pacientes Acompanhados" },
              { val: "98%", label: "Taxa de Satisfação" },
            ].map((s) => (
              <div key={s.label}>
                <div className="font-['Fraunces',serif] text-3xl text-primary font-[400]">{s.val}</div>
                <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative hidden md:block bg-secondary overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=900&h=1100&fit=crop&auto=format"
            alt="Psicólogo clínico em consultório"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-primary/10" />
          <div className="absolute bottom-10 left-10 right-10 bg-card/90 backdrop-blur-sm p-5 border border-border">
            <div className="flex items-center gap-3 mb-2">
              <Calendar size={16} className="text-accent" />
              <span className="text-xs tracking-widest uppercase text-muted-foreground">Próxima disponibilidade</span>
            </div>
            <p className="font-['Fraunces',serif] text-lg text-primary font-[400]">Esta semana · Presencial & Online</p>
            <p className="text-sm text-muted-foreground mt-1">Lisboa, Avenida da Liberdade 210, 3º andar</p>
          </div>
        </div>
      </section>

      {/* ── SOBRE ────────────────────────────────── */}
      <section id="sobre" className="py-24 md:py-32 bg-card">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-center">
            <div className="md:col-span-5 relative">
              <div className="aspect-[4/5] overflow-hidden bg-secondary">
                <img
                  src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=700&h=875&fit=crop&auto=format"
                  alt="Dr. José Malua, Psicólogo Clínico"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-5 -right-5 bg-accent text-accent-foreground p-5 hidden md:block">
                <div className="font-['Fraunces',serif] text-3xl font-[400]">12</div>
                <div className="text-xs leading-tight mt-0.5">Anos de<br />Prática Clínica</div>
              </div>
            </div>
            <div className="md:col-span-7">
              <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Sobre</span>
              <h2 className="font-['Fraunces',serif] font-[300] text-4xl md:text-5xl text-primary mt-3 mb-6 leading-[1.1]">
                Acredito que a mudança é possível para todos.
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Sou o Dr. José Malua, Psicólogo Clínico formado pela Universidade de Lisboa, com Mestrado em Psicologia Clínica e da Saúde e especialização em Terapia Cognitivo-Comportamental pelo Instituto Beck, na Filadélfia.
              </p>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Ao longo de 12 anos de prática clínica, acompanhei centenas de pessoas que chegaram exaustas, perdidas ou em sofrimento — e as vi encontrar o seu caminho de volta a si mesmas. Essa é a razão pela qual faço este trabalho.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  "Membro efetivo da Ordem dos Psicólogos Portugueses",
                  "Certificação em EMDR",
                  "Formação em Mindfulness-Based Cognitive Therapy (MBCT)",
                  "Supervisor clínico credenciado",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-accent mt-2 shrink-0" />
                    <span className="text-sm text-muted-foreground leading-tight">{item}</span>
                  </div>
                ))}
              </div>
              <a
                href="#contacto"
                className="inline-flex items-center gap-2 text-primary text-sm font-medium border-b border-primary pb-0.5 hover:border-accent hover:text-accent transition-colors duration-200"
              >
                Agendar uma conversa inicial
                <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── SERVIÇOS ─────────────────────────────── */}
      <section id="servicos" className="py-24 md:py-32 bg-background">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
            <div className="md:col-span-5">
              <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Serviços</span>
              <h2 className="font-['Fraunces',serif] font-[300] text-4xl md:text-5xl text-primary mt-3 leading-[1.1]">
                Áreas de Intervenção
              </h2>
            </div>
            <div className="md:col-span-7 flex items-end">
              <p className="text-muted-foreground leading-relaxed">
                Cada percurso terapêutico é único. As minhas intervenções são adaptadas às necessidades específicas de cada pessoa, com rigor técnico e genuíno cuidado humano.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-border">
            {SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="bg-card p-8 md:p-10 group hover:bg-secondary transition-colors duration-300 relative">
                  {s.tag && (
                    <span className="absolute top-6 right-6 text-[10px] tracking-widest uppercase bg-accent text-accent-foreground px-2 py-0.5">
                      {s.tag}
                    </span>
                  )}
                  <div className="w-10 h-10 bg-secondary group-hover:bg-background flex items-center justify-center mb-6 transition-colors duration-300">
                    <Icon size={18} className="text-primary" />
                  </div>
                  <h3 className="font-['Fraunces',serif] font-[400] text-xl text-primary mb-3">{s.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── ABORDAGEM ────────────────────────────── */}
      <section id="abordagem" className="py-24 md:py-32 bg-primary text-primary-foreground">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
            <div className="md:col-span-6">
              <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Metodologia</span>
              <h2 className="font-['Fraunces',serif] font-[300] text-4xl md:text-5xl mt-3 leading-[1.1]">
                Como trabalhamos juntos
              </h2>
            </div>
            <div className="md:col-span-6 flex items-end">
              <p className="text-primary-foreground/70 leading-relaxed">
                A terapia é um processo colaborativo. Não trago respostas prontas — ajudo-te a encontrar as tuas próprias.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-primary-foreground/10">
            {APPROACH_STEPS.map((step) => (
              <div key={step.num} className="bg-primary p-8 hover:bg-primary-foreground/5 transition-colors duration-200">
                <div className="font-['Fraunces',serif] text-5xl font-[300] text-accent/50 mb-4">{step.num}</div>
                <h3 className="font-['Fraunces',serif] font-[400] text-xl mb-3">{step.title}</h3>
                <p className="text-sm text-primary-foreground/65 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-16 pt-10 border-t border-primary-foreground/15 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: "Terapia Cognitivo-Comportamental (TCC)", desc: "Abordagem de eficácia comprovada para ansiedade, depressão e fobias." },
              { title: "ACT — Acceptance and Commitment Therapy", desc: "Flexibilidade psicológica e vida orientada por valores." },
              { title: "EMDR", desc: "Processamento de memórias traumáticas através de estimulação bilateral." },
            ].map((m) => (
              <div key={m.title} className="border border-primary-foreground/15 p-6">
                <h4 className="font-medium text-sm mb-2">{m.title}</h4>
                <p className="text-xs text-primary-foreground/60 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DEPOIMENTOS ──────────────────────────── */}
      <section id="depoimentos" className="py-24 md:py-32 bg-background">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="mb-14">
            <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Depoimentos</span>
            <h2 className="font-['Fraunces',serif] font-[300] text-4xl md:text-5xl text-primary mt-3 leading-[1.1] max-w-lg">
              O que dizem os meus pacientes
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-card border border-border p-8">
                <div className="flex gap-0.5 mb-5">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} size={12} className="fill-accent text-accent" />
                  ))}
                </div>
                <blockquote className="font-['Fraunces',serif] font-[300] italic text-lg text-foreground leading-relaxed mb-6">
                  "{t.text}"
                </blockquote>
                <div className="border-t border-border pt-4">
                  <div className="font-medium text-sm text-primary">{t.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-12 bg-secondary p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="font-['Fraunces',serif] text-3xl text-primary font-[400]">4.9 / 5.0</div>
              <div className="text-sm text-muted-foreground mt-1">Média de 187 avaliações verificadas · Google e Psychology Today</div>
            </div>
            <a
              href="#contacto"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground text-sm px-6 py-3 hover:bg-primary/90 transition-colors duration-200 whitespace-nowrap"
            >
              Começar o meu processo
              <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* ── ARTIGOS CTA ──────────────────────────── */}
      <section className="py-16 bg-card border-y border-border">
        <div className="max-w-6xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Conhecimento</span>
            <h2 className="font-['Fraunces',serif] font-[300] text-3xl md:text-4xl text-primary mt-2 leading-tight max-w-md">
              Artigos sobre saúde mental escritos pelo Dr. Malua
            </h2>
          </div>
          <Link
            to="/artigos"
            className="inline-flex items-center gap-2 border border-primary text-primary text-sm px-7 py-3 hover:bg-primary hover:text-primary-foreground transition-colors duration-200 whitespace-nowrap"
          >
            Ver todos os artigos
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────── */}
      <section className="py-20 bg-background">
        <div className="max-w-3xl mx-auto px-6 md:px-12">
          <h2 className="font-['Fraunces',serif] font-[300] text-3xl md:text-4xl text-primary mb-10">Perguntas frequentes</h2>
          <div className="divide-y divide-border">
            {FAQS.map((faq, i) => (
              <div key={i} className="py-5">
                <button
                  className="w-full flex items-center justify-between gap-4 text-left group"
                  onClick={() => setActiveAccordion(activeAccordion === i ? null : i)}
                >
                  <span className="font-medium text-sm text-foreground group-hover:text-primary transition-colors">{faq.q}</span>
                  <ChevronDown
                    size={16}
                    className={`shrink-0 text-muted-foreground transition-transform duration-200 ${activeAccordion === i ? "rotate-180" : ""}`}
                  />
                </button>
                {activeAccordion === i && (
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACTO ─────────────────────────────── */}
      <section id="contacto" className="py-24 md:py-32 bg-card border-t border-border">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16">
            <div className="md:col-span-5">
              <span className="text-xs tracking-[0.2em] uppercase text-accent font-medium">Contacto</span>
              <h2 className="font-['Fraunces',serif] font-[300] text-4xl md:text-5xl text-primary mt-3 mb-6 leading-[1.1]">
                O primeiro passo é o mais importante.
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-10">
                Envie uma mensagem e responderei em até 24 horas. A primeira consulta tem duração de 60 minutos e serve para nos conhecermos — sem compromisso.
              </p>
              <div className="mt-8 p-5 bg-secondary border-l-2 border-accent">
                <p className="text-sm text-primary font-medium mb-1">Consulta de orientação gratuita</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Ofereço uma chamada de 15 minutos sem custo para percebermos se esta terapia é adequada para si.
                </p>
              </div>
            </div>
            <div className="md:col-span-7">
              {formSent ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 border border-border bg-background">
                  <div className="w-12 h-12 bg-secondary flex items-center justify-center mb-5">
                    <Heart size={20} className="text-accent" />
                  </div>
                  <h3 className="font-['Fraunces',serif] text-2xl text-primary mb-2">Mensagem recebida.</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">Responderei em até 24 horas. Obrigado pela confiança — o primeiro passo é sempre o mais corajoso.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="bg-background border border-border p-8 md:p-10 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="text-xs tracking-wider uppercase text-muted-foreground block mb-1.5">Nome completo</label>
                      <input
                        type="text"
                        required
                        value={formData.nome}
                        onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                        className="w-full bg-input-background border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        placeholder="Maria da Silva"
                      />
                    </div>
                    <div>
                      <label className="text-xs tracking-wider uppercase text-muted-foreground block mb-1.5">Telefone</label>
                      <input
                        type="tel"
                        value={formData.telefone}
                        onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                        className="w-full bg-input-background border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        placeholder="+351 912 000 000"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs tracking-wider uppercase text-muted-foreground block mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-input-background border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      placeholder="maria@email.com"
                    />
                  </div>
                  <div>
                    <label className="text-xs tracking-wider uppercase text-muted-foreground block mb-1.5">Serviço de interesse</label>
                    <select
                      value={formData.servico}
                      onChange={(e) => setFormData({ ...formData, servico: e.target.value })}
                      className="w-full bg-input-background border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring appearance-none"
                    >
                      <option value="">Selecionar...</option>
                      <option>Psicoterapia Individual</option>
                      <option>Terapia de Casal</option>
                      <option>Psicologia Infantil e Juvenil</option>
                      <option>Avaliação Psicológica</option>
                      <option>Chamada de orientação gratuita (15 min)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs tracking-wider uppercase text-muted-foreground block mb-1.5">Mensagem</label>
                    <textarea
                      rows={4}
                      value={formData.mensagem}
                      onChange={(e) => setFormData({ ...formData, mensagem: e.target.value })}
                      className="w-full bg-input-background border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                      placeholder="Descreva brevemente o que o traz até aqui..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-primary text-primary-foreground py-3 text-sm font-medium hover:bg-primary/90 transition-colors duration-200 flex items-center justify-center gap-2"
                  >
                    Enviar Pedido de Consulta
                    <ArrowRight size={14} />
                  </button>
                  <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                    Os seus dados são confidenciais e protegidos pelo sigilo profissional. Nunca são partilhados com terceiros.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
