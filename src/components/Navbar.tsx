"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogIn, LogOut, Shield, User as UserIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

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
  const { user, isAuthenticated, isAdmin, logout, loading } = useAuth();

  if (pathname.startsWith('/admin') || pathname.startsWith('/patient')) {
    return null;
  }

  const onArticles = pathname === "/artigos" || pathname.startsWith("/artigos/");

  return (
    <>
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
            {isAdmin && (
              <li>
                <Link
                  href="/admin"
                  className="text-sm font-medium text-[var(--primary)] hover:underline flex items-center gap-1"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Painel Admin</span>
                </Link>
              </li>
            )}
          </ul>

          <div className="hidden md:flex items-center gap-4">
            {!loading && (
              <>
                {isAuthenticated ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--secondary)]/40 border border-[var(--border)] text-xs text-[var(--foreground)]">
                      <UserIcon className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span className="font-medium max-w-[120px] truncate">{user?.fullName}</span>
                    </div>
                    <button
                      onClick={logout}
                      className="text-xs text-[var(--muted-foreground)] hover:text-red-500 transition-colors flex items-center gap-1 cursor-pointer"
                      title="Terminar Sessão"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair</span>
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="text-sm text-[var(--foreground)] font-medium hover:text-[var(--primary)] transition-colors flex items-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Entrar</span>
                  </Link>
                )}
              </>
            )}

            <Link href="/#contacto" className="inline-flex items-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-sm px-5 py-2 hover:opacity-90 transition-opacity">
              Marcar Consulta
            </Link>
          </div>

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
            {isAdmin && (
              <Link href="/admin" className="text-sm font-medium text-[var(--primary)] flex items-center gap-1" onClick={() => setOpen(false)}>
                <Shield className="w-3.5 h-3.5" />
                <span>Painel Admin</span>
              </Link>
            )}

            <div className="pt-2 border-t border-[var(--border)] flex flex-col gap-3">
              {isAuthenticated ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--foreground)] font-medium">{user?.fullName}</span>
                  <button
                    onClick={() => { setOpen(false); logout(); }}
                    className="text-xs text-red-500 font-medium flex items-center gap-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Terminar Sessão</span>
                  </button>
                </div>
              ) : (
                <Link href="/login" className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2" onClick={() => setOpen(false)}>
                  <LogIn className="w-4 h-4 text-[var(--primary)]" />
                  <span>Iniciar Sessão</span>
                </Link>
              )}

              <Link href="/#contacto" className="text-sm bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-center" onClick={() => setOpen(false)}>
                Marcar Consulta
              </Link>
            </div>
          </div>
        )}
      </nav>
      <div className="h-16" />
    </>
  );
}
