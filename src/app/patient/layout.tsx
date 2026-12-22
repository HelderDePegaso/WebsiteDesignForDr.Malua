import Link from 'next/link';
import { CalendarDays, LayoutDashboard, Stethoscope } from 'lucide-react';

export default function PatientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/patient" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700">
              <Stethoscope className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-serif text-base font-bold">Área do Paciente</span>
              <span className="block text-xs text-[var(--muted-foreground)]">Dr. José Malua</span>
            </span>
          </Link>
          <nav aria-label="Navegação do paciente" className="flex items-center gap-2">
            <Link href="/patient" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-[var(--secondary)]">
              <LayoutDashboard className="h-4 w-4" />
              Início
            </Link>
            <Link href="/patient/sessoes" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-[var(--secondary)]">
              <CalendarDays className="h-4 w-4" />
              Sessões
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
