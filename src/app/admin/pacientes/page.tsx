'use client';

import React, { useState } from 'react';
import { Users, Search, Phone, Mail, FileText, Calendar, Plus, ChevronRight, Shield } from 'lucide-react';

interface Patient {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  status: 'Ativo' | 'Pausa' | 'Alta';
  totalSessions: number;
  lastSession: string;
  complaint: string;
}

const PATIENTS_MOCK: Patient[] = [
  { id: 'p-1', fullName: 'Ana Sofia Martins', email: 'ana.martins@exemplo.pt', phoneNumber: '+351 912 345 111', status: 'Ativo', totalSessions: 4, lastSession: 'Hoje', complaint: 'Acompanhamento de processo de luto' },
  { id: 'p-2', fullName: 'Pedro Miguel Santos', email: 'pedro.santos@exemplo.pt', phoneNumber: '+351 912 345 222', status: 'Ativo', totalSessions: 3, lastSession: 'Hoje', complaint: 'Fobia social e pânico em público' },
  { id: 'p-3', fullName: 'Mariana Duarte', email: 'mariana.duarte@exemplo.pt', phoneNumber: '+351 912 345 333', status: 'Ativo', totalSessions: 6, lastSession: 'Hoje', complaint: 'Desenvolvimento pessoal' },
  { id: 'p-4', fullName: 'João Carlos Ramos', email: 'joao.ramos@exemplo.pt', phoneNumber: '+351 912 345 444', status: 'Ativo', totalSessions: 1, lastSession: 'Agendada', complaint: 'Ansiedade generalizada' },
  { id: 'p-5', fullName: 'Teresa Alvares', email: 'teresa.alvares@exemplo.pt', phoneNumber: '+351 912 345 555', status: 'Ativo', totalSessions: 2, lastSession: 'Amanhã', complaint: 'Gestão de stress profissional' },
  { id: 'p-6', fullName: 'Rui Fernandes', email: 'rui.fernandes@exemplo.pt', phoneNumber: '+351 912 345 666', status: 'Alta', totalSessions: 12, lastSession: '15 de Julho', complaint: 'Processo concluído com alta médica' },
];

export default function PacientesPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'Todos' | 'Ativo' | 'Alta'>('Todos');

  const filtered = PATIENTS_MOCK.filter((p) => {
    const matchesSearch = p.fullName.toLowerCase().includes(search.toLowerCase()) || p.email.toLowerCase().includes(search.toLowerCase()) || p.phoneNumber.includes(search);
    const matchesStatus = filterStatus === 'Todos' || p.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Users className="w-5 h-5 text-[var(--primary)]" />
            <span>Fichas e Registos de Pacientes</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Gestão dos dados clínicos, histórico de acompanhamento e ficheiros de cada paciente do Dr. José Malua.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-medium rounded-xl hover:opacity-90 transition-opacity cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>Novo Paciente</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--muted-foreground)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, e-mail ou telemóvel..."
            className="w-full pl-9 pr-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
          />
        </div>

        <div className="flex items-center gap-2">
          {(['Todos', 'Ativo', 'Alta'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                filterStatus === st
                  ? 'bg-[var(--primary)] text-white font-semibold shadow-xs'
                  : 'bg-[var(--background)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Patients Table / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((patient) => (
          <div
            key={patient.id}
            className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs hover:border-[var(--primary)]/50 transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-serif font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">
                    {patient.fullName}
                  </h2>
                  <span className="text-[10px] font-mono text-[var(--muted-foreground)] uppercase">ID: {patient.id}</span>
                </div>
                <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                  patient.status === 'Ativo' ? 'bg-emerald-500/10 text-emerald-700' : 'bg-gray-500/10 text-gray-600'
                }`}>
                  {patient.status}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                  <span className="truncate">{patient.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                  <span>{patient.phoneNumber}</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--muted-foreground)]">
                <span className="font-semibold text-[var(--foreground)] block text-[11px] mb-0.5">Queixa / Motivo:</span>
                <p className="line-clamp-2 text-[11px]">{patient.complaint}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
              <div className="flex items-center gap-3 text-[11px] text-[var(--muted-foreground)]">
                <span className="flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <b>{patient.totalSessions}</b> sessões
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {patient.lastSession}
                </span>
              </div>

              <button className="p-1.5 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors cursor-pointer" title="Ver Ficha Clínica Completa">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
