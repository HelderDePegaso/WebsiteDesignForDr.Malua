'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@prisma/client';
import {
  LayoutDashboard,
  Calendar,
  Layers,
  Users,
  Video,
  FileText,
  BookOpen,
  Briefcase,
  Sparkles,
  UserCheck,
  Settings,
  CalendarCheck,
  Clock,
  Bell,
  ShieldCheck,
  Sliders,
  LogOut,
  ChevronDown,
  X,
  User as UserIcon,
} from 'lucide-react';

interface AdminSidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

interface NavSubItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface NavGroupItem {
  label: string;
  icon: React.ElementType;
  key: string;
  subItems: NavSubItem[];
}

interface NavSingleItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

type NavEntry =
  | ({ type: 'single' } & NavSingleItem)
  | ({ type: 'group' } & NavGroupItem);

export default function AdminSidebar({ mobileOpen = false, onMobileClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const isPsychologist = user?.role === UserRole.PSYCHOLOGIST;
  const isPatientArea = pathname.startsWith('/patient');
  const isPatient = user?.role === UserRole.PATIENT || isPatientArea;

  // State to track expanded accordion groups
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    conteudo: pathname.startsWith('/admin/conteudo'),
    configuracoes: pathname.startsWith('/admin/configuracoes'),
  });

  // Auto-expand accordion when navigating to a child route
  useEffect(() => {
    if (pathname.startsWith('/admin/conteudo')) {
      setExpandedGroups((prev) => ({ ...prev, conteudo: true }));
    }
    if (pathname.startsWith('/admin/configuracoes')) {
      setExpandedGroups((prev) => ({ ...prev, configuracoes: true }));
    }
  }, [pathname]);

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  const allNavEntries: NavEntry[] = [
    {
      type: 'single',
      label: 'Dashboard',
      href: '/admin',
      icon: LayoutDashboard,
    },
    {
      type: 'single',
      label: 'Agenda',
      href: '/admin/agenda',
      icon: Calendar,
    },
    {
      type: 'single',
      label: 'Sessões',
      href: '/admin/sessoes',
      icon: Layers,
    },
    {
      type: 'single',
      label: 'Pacientes',
      href: '/admin/pacientes',
      icon: Users,
    },
    {
      type: 'single',
      label: 'Atendimento Online',
      href: '/admin/atendimento-online',
      icon: Video,
    },
    {
      type: 'group',
      label: 'Conteúdo',
      key: 'conteudo',
      icon: FileText,
      subItems: [
        { label: 'Artigos', href: '/admin/conteudo/artigos', icon: BookOpen },
        { label: 'Serviços', href: '/admin/conteudo/servicos', icon: Briefcase },
        { label: 'Áreas de Atendimento', href: '/admin/conteudo/areas', icon: Sparkles },
      ],
    },
    {
      type: 'single',
      label: 'Perfil Profissional',
      href: '/admin/perfil',
      icon: UserCheck,
    },
    {
      type: 'group',
      label: 'Configurações',
      key: 'configuracoes',
      icon: Settings,
      subItems: [
        { label: 'Disponibilidade', href: '/admin/configuracoes/disponibilidade', icon: CalendarCheck },
        { label: 'Horários de Atendimento', href: '/admin/configuracoes/horarios', icon: Clock },
        { label: 'Notificações', href: '/admin/configuracoes/notificacoes', icon: Bell },
        { label: 'Segurança', href: '/admin/configuracoes/seguranca', icon: ShieldCheck },
        { label: 'Preferências', href: '/admin/configuracoes/preferencias', icon: Sliders },
      ],
    },
  ];
  const patientNavEntries: NavEntry[] = [
    { type: 'single', label: 'Início', href: '/patient', icon: LayoutDashboard },
    { type: 'single', label: 'As minhas sessões', href: '/patient/sessoes', icon: Calendar },
  ];
  const navEntries = isPatientArea
    ? user?.role === UserRole.PATIENT ? patientNavEntries : []
    : isPatient
    ? patientNavEntries
    : isPsychologist
    ? allNavEntries.filter((entry) => entry.type === 'single'
      && ['/admin/agenda', '/admin/sessoes', '/admin/pacientes', '/admin/atendimento-online'].includes(entry.href))
    : allNavEntries;

  const isExactActive = (href: string) => {
    if (href === '/admin' || href === '/patient') return pathname === href;
    return pathname === href || pathname.startsWith(href + '/');
  };

  const isGroupActive = (subItems: NavSubItem[]) => {
    return subItems.some((item) => pathname === item.href || pathname.startsWith(item.href + '/'));
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#1B4332] text-[#F9F8F5] select-none border-r border-[#2D5A46]">
      
      {/* Top Header: Brand & Doctor Persona */}
      <div className="p-5 border-b border-[#2D5A46] flex items-center justify-between">
        <Link
          href={isPatient ? '/patient' : isPsychologist ? '/admin/atendimento-online' : '/admin'}
          className="flex items-center gap-3 group"
          onClick={onMobileClose}
        >
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white border border-white/15 group-hover:scale-105 transition-transform">
            <UserIcon className="w-5 h-5 text-emerald-200" />
          </div>
          <div className="leading-tight">
            <h2 className="font-serif font-semibold text-base text-white tracking-tight">
              {isPatient ? 'Área do Paciente' : 'Dr. José Malua'}
            </h2>
            <p className="text-[10px] tracking-wider uppercase text-emerald-200/70 font-medium">
              {isPatient ? 'Psicologia Clínica' : 'Psicólogo Clínico · OPP 42817'}
            </p>
          </div>
        </Link>

        {/* Mobile Close Button */}
        {onMobileClose && (
          <button
            onClick={onMobileClose}
            className="md:hidden p-1.5 rounded-lg text-emerald-200/80 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Fechar Menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Online Status Badge */}
      <div className="px-5 py-2.5 bg-black/15 border-b border-[#2D5A46] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-emerald-300 font-medium">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
          </span>
          <span>{isPatient ? 'Portal do Paciente' : 'Consultório Ativo'}</span>
        </div>
        <span className="text-[10px] text-emerald-200/60 uppercase font-mono tracking-wider">
          {user?.fullName?.split(' ')[0] || (isPatient ? '' : 'Malua')}
        </span>
      </div>

      {/* Main Navigation Tree */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin scrollbar-thumb-emerald-800">
        {navEntries.map((entry, index) => {
          if (entry.type === 'single') {
            const active = isExactActive(entry.href);
            const Icon = entry.icon;

            return (
              <Link
                key={entry.href}
                href={entry.href}
                onClick={onMobileClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group relative ${
                  active
                    ? 'bg-white text-[#1B4332] shadow-md font-semibold'
                    : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 transition-transform ${active ? 'text-[#1B4332]' : 'text-emerald-300 group-hover:scale-110'}`} />
                <span className="truncate">{entry.label}</span>
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#1B4332]" />
                )}
              </Link>
            );
          }

          if (entry.type === 'group') {
            const groupActive = isGroupActive(entry.subItems);
            const isExpanded = !!expandedGroups[entry.key];
            const GroupIcon = entry.icon;

            return (
              <div key={entry.key} className="space-y-1">
                {/* Group Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleGroup(entry.key)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group cursor-pointer ${
                    groupActive && !isExpanded
                      ? 'bg-white/15 text-white font-semibold'
                      : 'text-emerald-100/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <GroupIcon className="w-4 h-4 shrink-0 text-emerald-300 group-hover:scale-110 transition-transform" />
                    <span className="truncate">{entry.label}</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-emerald-300/80 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>

                {/* Submenu Children */}
                {isExpanded && (
                  <div className="ml-4 pl-3 border-l border-emerald-700/60 space-y-1 pt-1 pb-1 animate-fadeIn">
                    {entry.subItems.map((subItem) => {
                      const subActive = isExactActive(subItem.href);
                      const SubIcon = subItem.icon;

                      return (
                        <Link
                          key={subItem.href}
                          href={subItem.href}
                          onClick={onMobileClose}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                            subActive
                              ? 'bg-white text-[#1B4332] font-semibold shadow-sm'
                              : 'text-emerald-200/70 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <SubIcon className={`w-3.5 h-3.5 shrink-0 ${subActive ? 'text-[#1B4332]' : 'text-emerald-300/70'}`} />
                          <span className="truncate">{subItem.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return null;
        })}
      </nav>

      {/* Footer / Isolated Logout Button */}
      {user && (
        <div className="p-4 border-t border-[#2D5A46] bg-black/10">
          <button
            onClick={() => {
              if (onMobileClose) onMobileClose();
              logout();
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-500/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Terminar Sessão</span>
          </button>
        </div>
      )}

    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar (w-64, sticky) */}
      <aside className="hidden md:block w-64 h-screen sticky top-0 shrink-0 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (Collapsible) */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-fadeIn"
            onClick={onMobileClose}
          />

          {/* Slide-out Panel */}
          <aside className="relative w-72 max-w-[80vw] h-full shadow-2xl z-10 animate-slideInLeft">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
