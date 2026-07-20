"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const ANCHOR_LINKS = [
  { label: "Sobre", href: "/#sobre" },
  { label: "Serviços", href: "/#servicos" },
  { label: "Abordagem", href: "/#abordagem" },
  { label: "Depoimentos", href: "/#depoimentos" },
  { label: "Contacto", href: "/#contacto" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const onArticles = pathname === "/artigos" || pathname.startsWith("/artigos/");

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border)]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex flex-col leading-none">
          <span className="font-[family-name:var(--font-fraunces)] font-light text-lg tracking-tight text-[var(--primary)]">
            Dr. José Malua
          </span>
          <span className="text-[10px] tracking-[0.15em] uppercase text-[var(--muted-foreground)]">
            Psicólogo Clínico · Ordem nº 42.817
          </span>
        </Link>

        <ul className="hidden md:flex items-center gap-8">
          {ANCHOR_LINKS.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors duration-200">
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/artigos"
              className={`text-sm transition-colors duration-200 ${onArticles ? "text-[var(--foreground)] font-medium" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
            >
              Artigos
            </Link>
          </li>
        </ul>

        <Link href="/#contacto" className="hidden md:inline-flex items-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-sm px-5 py-2 hover:opacity-90 transition-opacity">
          Marcar Consulta
        </Link>

        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-[var(--background)] border-t border-[var(--border)] px-6 py-4 flex flex-col gap-4">
          {ANCHOR_LINKS.map((l) => (
            <Link key={l.label} href={l.href} className="text-sm text-[var(--muted-foreground)]" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link href="/artigos" className={`text-sm ${onArticles ? "font-medium" : "text-[var(--muted-foreground)]"}`} onClick={() => setOpen(false)}>
            Artigos
          </Link>
          <Link href="/#contacto" className="text-sm bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-center" onClick={() => setOpen(false)}>
            Marcar Consulta
          </Link>
        </div>
      )}
    </nav>
  );
}
