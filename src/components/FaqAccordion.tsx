"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  { q: "Qual é a duração e frequência das sessões?", a: "As sessões têm 50 minutos de duração. A frequência habitual é semanal, especialmente no início do processo. À medida que há progressos, pode passar para quinzenal." },
  { q: "Ofereço sessões online?", a: "Sim. Ofereço sessões presenciais no meu consultório em Lisboa e sessões por videochamada para todo o território nacional e para a diáspora portuguesa." },
  { q: "As consultas têm cobertura de seguro de saúde?", a: "Muitos seguros de saúde comparticipam as consultas de psicologia. Recomendo que verifique as condições da sua apólice. Emito recibo com o número de ordem para reembolso." },
  { q: "Como sei se preciso de psicologia ou psiquiatria?", a: "A psicologia foca-se na terapia pela palavra e mudança de padrões. A psiquiatria incide na medicação. Muitas vezes trabalham em complemento. Na dúvida, uma primeira consulta comigo pode ajudar a esclarecer." },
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
