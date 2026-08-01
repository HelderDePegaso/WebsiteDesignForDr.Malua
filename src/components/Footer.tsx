"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Mail, MapPin } from "lucide-react";

const LINKS = [
  { label: "Sobre", href: "/#sobre" },
  { label: "Serviços", href: "/#servicos" },
  { label: "Abordagem", href: "/#abordagem" },
  { label: "Depoimentos", href: "/#depoimentos" },
  { label: "Contacto", href: "/#contacto" },
  { label: "Artigos", href: "/artigos" },
];

export default function Footer() {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="bg-[var(--primary)] text-[var(--primary-foreground)] py-12">
      <div className="max-w-6xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/15">
          <div>
            <div className="font-[family-name:var(--font-fraunces)] font-light text-xl mb-1">Dr. José Malua</div>
            <div className="text-xs tracking-[0.15em] uppercase text-white/50">Psicólogo Clínico · OPP nº 42.817</div>
            <p className="text-xs text-white/55 leading-relaxed mt-4 max-w-xs">
              Consultório em Lisboa. Atendimento presencial e online para todo o país.
            </p>
          </div>
          <div>
            <div className="text-xs tracking-widest uppercase text-white/50 mb-4">Navegação</div>
            <ul className="space-y-2">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-white/70 hover:text-white transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="text-xs tracking-widest uppercase text-white/50 mb-4">Horário</div>
            <div className="space-y-1.5 text-sm text-white/70">
              <div className="flex justify-between gap-6"><span>Segunda – Sexta</span><span>9h – 20h</span></div>
              <div className="flex justify-between gap-6"><span>Sábado</span><span>10h – 14h</span></div>
              <div className="flex justify-between gap-6"><span>Domingo</span><span>Fechado</span></div>
            </div>
            <div className="mt-5 space-y-2">
              {[
                { Icon: Phone, label: "+351 912 345 678" },
                { Icon: Mail, label: "jose.malua@psicologia.pt" },
                { Icon: MapPin, label: "Av. da Liberdade, 210 · Lisboa" },
              ].map(({ Icon, label }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon size={12} className="text-white/50 shrink-0" />
                  <span className="text-xs text-white/60">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <span>© 2024 Dr. José Malua. Todos os direitos reservados.</span>
          <span>Membro da Ordem dos Psicólogos Portugueses</span>
        </div>
      </div>
    </footer>
  );
}
