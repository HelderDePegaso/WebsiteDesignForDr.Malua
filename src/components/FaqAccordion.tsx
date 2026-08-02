"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Qual é a duração e frequência das consultas?",
    a: "As consultas individuais têm a duração de 50 minutos e as consultas iniciais ou de casal têm 60 a 75 minutos. A frequência habitual é semanal ou quinzenal, adaptada ao plano terapêutico individual."
  },
  {
    q: "Como funcionam as consultas online?",
    a: "As consultas online realizam-se via plataforma digital segura (videochamada). Estão disponíveis para todo o território de Angola e para a diáspora angolana no estrangeiro com a mesma eficácia e sigilo profissional."
  },
  {
    q: "Como solicitar uma Avaliação Psicológica Forense ou Perícia Judicial?",
    a: "Para pareceres técnicos, laudos periciais ou avaliações no âmbito de processos judiciais, é realizada uma primeira reunião de triagem técnica. Os documentos cumprem todos os requisitos legais e deontológicos exigidos pelos tribunais."
  },
  {
    q: "Quais são os métodos de pagamento aceites?",
    a: "Aceitamos transferência bancária (TPA/Multicaixas/Express em Kwanzas - Kz). É emitida fatura/recibo com o número da Ordem dos Psicólogos (OPP Nº 002325)."
  },
  {
    q: "Como saber se preciso de Psicologia Clínica ou Perícia Judicial?",
    a: "A Psicologia Clínica foca-se no tratamento do sofrimento emocional e desenvolvimento pessoal. A Perícia Judicial foca-se na avaliação técnica do funcionamento psicológico para fins legais. Uma consulta inicial com o Dr. Malua ajudará a orientar a sua necessidade."
  },
];

export default function FaqAccordion() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="divide-y divide-[var(--border)]">
      {FAQS.map((faq, i) => (
        <div key={i} className="py-5">
          <button className="w-full flex items-center justify-between gap-4 text-left group" onClick={() => setActive(active === i ? null : i)}>
            <span className="font-medium text-sm text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">{faq.q}</span>
            <ChevronDown size={16} className={`shrink-0 text-[var(--muted-foreground)] transition-transform duration-200 ${active === i ? "rotate-180" : ""}`} />
          </button>
          {active === i && <p className="mt-3 text-sm text-[var(--muted-foreground)] leading-relaxed">{faq.a}</p>}
        </div>
      ))}
    </div>
  );
}
