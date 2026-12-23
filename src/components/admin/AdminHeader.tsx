'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@prisma/client';
import { Menu, Bell, ShieldCheck, User } from 'lucide-react';

interface AdminHeaderProps {
  onMenuToggle: () => void;
}

const PATH_NAMES: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/agenda': 'Agenda & Calendário',
  '/admin/sessoes': 'Gestão de Sessões',
  '/admin/pacientes': 'Fichas de Pacientes',
  '/admin/atendimento-online': 'Atendimento Online',
  '/admin/conteudo/artigos': 'Conteúdo / Artigos',
  '/admin/conteudo/servicos': 'Conteúdo / Serviços',
  '/admin/conteudo/areas': 'Conteúdo / Áreas de Atendimento',
  '/admin/perfil': 'Perfil Profissional',
  '/admin/configuracoes/disponibilidade': 'Configurações / Disponibilidade',
  '/admin/configuracoes/horarios': 'Configurações / Horários de Atendimento',
  '/admin/configuracoes/notificacoes': 'Configurações / Notificações',
  '/admin/configuracoes/seguranca': 'Configurações / Segurança',
  '/admin/configuracoes/preferencias': 'Configurações / Preferências',
};

export default function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const title = PATH_NAMES[pathname] || 'Painel Administrativo';

  return (
    <header className="h-16 bg-[var(--background)] border-b border-[var(--border)] px-4 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs backdrop-blur-md">
      
      {/* Left: Mobile Toggle & Page Title / Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="md:hidden p-2 rounded-xl text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer"
          aria-label="Abrir menu lateral"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Painel Clínico</span>
            <span>/</span>
            <span className="font-medium text-[var(--foreground)]">{title.split('/')[0].trim()}</span>
          </div>
          <h1 className="text-base md:text-lg font-serif font-bold text-[var(--foreground)] leading-tight">
            {title}
          </h1>
        </div>
      </div>

      {/* Right: Quick Notifications & Profile Pill */}
      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <button
          className="relative p-2 rounded-xl text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer"
          title="Notificações"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-[var(--background)]" />
        </button>

        {/* Doctor Persona Pill */}
        <div className="hidden sm:flex items-center gap-3 pl-3 border-l border-[var(--border)]">
          <div className="w-8 h-8 rounded-full bg-[var(--primary)] text-white flex items-center justify-center font-serif text-xs font-bold shadow-xs">
            <User className="w-4 h-4 text-emerald-200" />
          </div>
          <div className="text-left leading-none">
            <p className="text-xs font-semibold text-[var(--foreground)]">
              {user?.fullName || 'Dr. José Malua'}
            </p>
            <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">
              {user?.role === UserRole.PSYCHOLOGIST ? 'Psicólogo Clínico' : 'Administrador Clínico'}
            </p>
          </div>
        </div>
      </div>

    </header>
  );
}
