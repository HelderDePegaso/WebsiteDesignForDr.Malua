'use client';

import React, { useState } from 'react';
import { Layers, Clock, CheckCircle2, PlayCircle, CheckCheck, XCircle, UserX, Calendar, Video, MapPin, Search } from 'lucide-react';

type SessionStatus = 'SOLICITADA' | 'CONFIRMADA' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA' | 'AUSENTE';

interface SessionItem {
  id: string;
  patientName: string;
  dateTime: string;
  type: 'Presencial' | 'Online';
  complaint: string;
  status: SessionStatus;
  sessionNumber: number;
}

const INITIAL_SESSIONS: SessionItem[] = [
  {
    id: 's-1',
    patientName: 'João Carlos Ramos',
    dateTime: 'Hoje às 17:00',
    type: 'Online',
    complaint: 'Ansiedade generalizada e perturbação do sono',
    status: 'SOLICITADA',
    sessionNumber: 1,
  },
  {
    id: 's-2',
    patientName: 'Teresa Alvares',
    dateTime: 'Amanhã às 14:00',
    type: 'Presencial',
    complaint: 'Gestão de stress profissional e burnout',
    status: 'SOLICITADA',
    sessionNumber: 2,
  },
  {
    id: 's-3',
    patientName: 'Ana Sofia Martins',
    dateTime: 'Hoje às 10:00',
    type: 'Presencial',
    complaint: 'Acompanhamento de processo de luto',
    status: 'CONFIRMADA',
    sessionNumber: 4,
  },
  {
    id: 's-4',
    patientName: 'Mariana Duarte',
    dateTime: 'Hoje às 15:00',
    type: 'Presencial',
    complaint: 'Desenvolvimento pessoal e auto-estima',
    status: 'CONFIRMADA',
    sessionNumber: 6,
  },
  {
    id: 's-5',
    patientName: 'Pedro Miguel Santos',
    dateTime: 'Hoje às 11:30',
    type: 'Online',
    complaint: 'Fobia social e pânico em público',
    status: 'EM_ANDAMENTO',
    sessionNumber: 3,
  },
  {
    id: 's-6',
    patientName: 'Rui Fernandes',
    dateTime: 'Ontem às 16:00',
    type: 'Presencial',
    complaint: 'Reestruturação cognitiva',
    status: 'CONCLUIDA',
    sessionNumber: 8,
  },
  {
    id: 's-7',
    patientName: 'Inês Carvalho',
    dateTime: '29 de Julho às 11:00',
    type: 'Online',
    complaint: 'Cancelado a pedido da paciente por incompatibilidade',
    status: 'CANCELADA',
    sessionNumber: 2,
  },
  {
    id: 's-8',
    patientName: 'Filipe Nogueira',
    dateTime: '28 de Julho às 18:00',
    type: 'Presencial',
    complaint: 'Falta injustificada à sessão agendada',
    status: 'AUSENTE',
    sessionNumber: 1,
  },
];

const COLUMNS: { key: SessionStatus; label: string; icon: React.ElementType; color: string; bgHeader: string }[] = [
  { key: 'SOLICITADA', label: 'Solicitadas', icon: Clock, color: 'text-amber-600', bgHeader: 'bg-amber-500/10 border-amber-500/20' },
  { key: 'CONFIRMADA', label: 'Confirmadas', icon: CheckCircle2, color: 'text-emerald-600', bgHeader: 'bg-emerald-500/10 border-emerald-500/20' },
  { key: 'EM_ANDAMENTO', label: 'Em andamento', icon: PlayCircle, color: 'text-blue-600', bgHeader: 'bg-blue-500/10 border-blue-500/20' },
  { key: 'CONCLUIDA', label: 'Concluídas', icon: CheckCheck, color: 'text-indigo-600', bgHeader: 'bg-indigo-500/10 border-indigo-500/20' },
  { key: 'CANCELADA', label: 'Canceladas', icon: XCircle, color: 'text-red-600', bgHeader: 'bg-red-500/10 border-red-500/20' },
  { key: 'AUSENTE', label: 'Ausentes', icon: UserX, color: 'text-purple-600', bgHeader: 'bg-purple-500/10 border-purple-500/20' },
];

export default function SessoesPage() {
  const [sessions] = useState<SessionItem[]>(INITIAL_SESSIONS);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<SessionStatus | 'TODAS'>('TODAS');

  const filteredSessions = sessions.filter((s) => {
    const matchesSearch = s.patientName.toLowerCase().includes(search.toLowerCase()) || s.complaint.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === 'TODAS' || s.status === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[var(--primary)]" />
            <span>Kanban Operacional de Sessões</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Controlo completo do fluxo de atendimento clínico nos 6 estados operacionais.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--muted-foreground)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar paciente ou nota..."
            className="w-full pl-9 pr-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
          />
        </div>
      </div>

      {/* Tabs Filter for Quick View */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setActiveTab('TODAS')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'TODAS'
              ? 'bg-[var(--primary)] text-white shadow-xs'
              : 'bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
          }`}
        >
          Todas as Sessões ({sessions.length})
        </button>

        {COLUMNS.map((col) => {
          const count = sessions.filter((s) => s.status === col.key).length;
          const isActive = activeTab === col.key;

          return (
            <button
              key={col.key}
              onClick={() => setActiveTab(col.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-[var(--primary)] text-white shadow-xs font-semibold'
                  : 'bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
              }`}
            >
              <span>{col.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-[var(--secondary)] text-[var(--foreground)]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 6-Column Operational Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-start">
        {COLUMNS.map((col) => {
          const colSessions = filteredSessions.filter((s) => s.status === col.key);
          const ColIcon = col.icon;

          return (
            <div key={col.key} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-3.5 space-y-3 min-h-[400px]">
              
              {/* Column Header */}
              <div className={`p-2.5 rounded-xl border flex items-center justify-between ${col.bgHeader}`}>
                <div className="flex items-center gap-2">
                  <ColIcon className={`w-4 h-4 ${col.color}`} />
                  <h2 className="text-xs font-bold font-serif text-[var(--foreground)]">
                    {col.label}
                  </h2>
                </div>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/80 dark:bg-black/40 text-[var(--foreground)]">
                  {colSessions.length}
                </span>
              </div>

              {/* Cards list inside column */}
              <div className="space-y-3">
                {colSessions.length === 0 ? (
                  <div className="p-4 text-center text-[11px] text-[var(--muted-foreground)] italic border border-dashed border-[var(--border)] rounded-xl">
                    Sem sessões nesta fase
                  </div>
                ) : (
                  colSessions.map((session) => (
                    <div
                      key={session.id}
                      className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 shadow-xs space-y-2 hover:border-[var(--primary)]/50 transition-all"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--primary)]">Sessão #{session.sessionNumber}</span>
                        <span className={`px-2 py-0.5 rounded-md font-medium text-[10px] ${session.type === 'Online' ? 'bg-indigo-500/10 text-indigo-700' : 'bg-emerald-500/10 text-emerald-700'}`}>
                          {session.type === 'Online' ? <Video className="w-3 h-3 inline mr-1" /> : <MapPin className="w-3 h-3 inline mr-1" />}
                          {session.type}
                        </span>
                      </div>

                      <h3 className="text-xs font-bold text-[var(--foreground)]">
                        {session.patientName}
                      </h3>

                      <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-2 leading-relaxed">
                        {session.complaint}
                      </p>

                      <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-[10px] text-[var(--muted-foreground)]">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {session.dateTime}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
}
