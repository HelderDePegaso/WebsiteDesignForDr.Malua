'use client';

import { useState } from 'react';
import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@prisma/client';

function getPageTitle(pathname: string) {
  if (pathname === '/patient') return 'Início';
  if (pathname === '/patient/sessoes') return 'As minhas sessões';
  if (pathname.startsWith('/patient/sessoes/')) return 'Detalhes da sessão';
  return 'Área do Paciente';
}

export default function PatientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--foreground)] font-sans antialiased">
      <AdminSidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/95 px-4 shadow-xs backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] md:hidden"
              aria-label="Abrir menu lateral"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs text-[var(--muted-foreground)]">Área do Paciente</p>
              <h1 className="font-serif text-base font-bold md:text-lg">{getPageTitle(pathname)}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user?.role === UserRole.PATIENT ? (
              <span className="hidden max-w-48 truncate text-sm font-medium sm:inline">{user.fullName}</span>
            ) : (
              <Link href="/login" className="text-sm font-semibold text-emerald-700 hover:underline">Iniciar sessão</Link>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
