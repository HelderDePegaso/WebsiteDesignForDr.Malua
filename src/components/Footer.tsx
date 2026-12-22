"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, Mail, MapPin } from "lucide-react";

const LINKS = [
  { label: "Sobre", href: "/#sobre" },
  { label: "Especialidades", href: "/#servicos" },
  { label: "Tabela de Preços (Kz)", href: "/#precos" },
  { label: "Contacto", href: "/#contacto" },
  { label: "Artigos", href: "/artigos" },
];

export default function Footer() {
  const pathname = usePathname();

  if (pathname.startsWith('/admin') || pathname.startsWith('/patient')) {
    return null;
  }

  return (
    <footer className="bg-[var(--primary)] text-[var(--primary-foreground)] py-12">
      <div className="max-w-6xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/15">
          <div>
            <div className="font-[family-name:var(--font-fraunces)] font-light text-xl mb-1">Dr. José Domingos Malua</div>
            <div className="text-xs tracking-[0.15em] uppercase text-white/50">Psicólogo Clínico & Forense · OPP Nº 002325</div>
            <p className="text-xs text-white/55 leading-relaxed mt-4 max-w-xs">
              MALUAPSI — Psicologia Clínica, Perícia Judicial e Saúde Mental. Consultório em Luanda, Angola. Atendimento presencial e online.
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
            <div className="text-xs tracking-widest uppercase text-white/50 mb-4">Contactos Diretos</div>
            <div className="space-y-2.5">
              {[
                { Icon: Phone, label: "+244 956 042 037 (WhatsApp)" },
                { Icon: Mail, label: "info.geral@maluapsi.com" },
                { Icon: Mail, label: "malua989@gmail.com" },
                { Icon: MapPin, label: "Luanda · Angola" },
              ].map(({ Icon, label }) => (
                <div key={label} className="flex items-center gap-2">
                  <Icon size={14} className="text-white/50 shrink-0" />
                  <span className="text-xs text-white/70 font-mono">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <span>© 2025 MALUAPSI — Dr. José Domingos Malua. Todos os direitos reservados.</span>
          <span>Ordem dos Psicólogos · OPP Nº 002325</span>
        </div>
      </div>
    </footer>
  );
}
