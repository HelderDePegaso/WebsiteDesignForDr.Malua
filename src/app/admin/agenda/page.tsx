'use client';

import React, { useState } from 'react';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, Filter, Video, MapPin, Plus } from 'lucide-react';

export default function AgendaPage() {
  const [viewMode, setViewMode] = useState<'dia' | 'semana' | 'mes'>('dia');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[var(--primary)]" />
            <span>Agenda & Calendário Clínico</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Gestão unificada das consultas presenciais e online do Dr. José Malua.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[var(--secondary)]/50 p-1 rounded-xl border border-[var(--border)] text-xs font-medium">
            {(['dia', 'semana', 'mes'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[var(--primary)] text-white shadow-xs font-semibold'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {mode === 'dia' ? 'Dia' : mode === 'semana' ? 'Semana' : 'Mês'}
              </button>
            ))}
          </div>

          <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-medium rounded-xl hover:opacity-90 transition-opacity cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>Novo Agendamento</span>
          </button>
        </div>
      </div>

      {/* Date Navigator Bar */}
      <div className="flex items-center justify-between bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <button className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-[var(--foreground)] font-serif px-2">
            Segunda-feira, 1 de Agosto de 2026
          </span>
          <button className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
          <button className="ml-2 text-xs font-semibold text-[var(--primary)] hover:underline">
            Hoje
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtrar por:</span>
          </div>
          <select className="text-xs bg-[var(--background)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--foreground)] focus:outline-none">
            <option value="todos">Todos os Atendimentos</option>
            <option value="presencial">Apenas Presenciais</option>
            <option value="online">Apenas Online</option>
          </select>
        </div>
      </div>

      {/* Timeline Schedule Grid */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-serif font-bold text-[var(--muted-foreground)] uppercase tracking-wider">
          Horários Registados para Hoje
        </h2>

        <div className="space-y-3">
          {[
            { time: '09:00 - 10:00', patient: 'Livre', status: 'Disponível', isFree: true },
            { time: '10:00 - 11:00', patient: 'Ana Sofia Martins', type: 'Presencial', location: 'Consultório 2 · Lisboa', status: 'Confirmada', isFree: false },
            { time: '11:30 - 12:30', patient: 'Pedro Miguel Santos', type: 'Online', location: 'Sala Virtual WebRTC', status: 'Em andamento', isFree: false },
            { time: '14:00 - 15:00', patient: 'Livre', status: 'Disponível', isFree: true },
            { time: '15:00 - 16:00', patient: 'Mariana Duarte', type: 'Presencial', location: 'Consultório 2 · Lisboa', status: 'Confirmada', isFree: false },
            { time: '17:00 - 18:00', patient: 'João Carlos Ramos', type: 'Online', location: 'Sala Virtual WebRTC', status: 'Solicitada', isFree: false },
          ].map((slot, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                slot.isFree
                  ? 'bg-dashed border-[var(--border)] bg-[var(--secondary)]/10 text-[var(--muted-foreground)] opacity-70'
                  : 'bg-[var(--background)] border-[var(--border)] shadow-xs hover:border-[var(--primary)]/40'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--primary)] px-3 py-1 bg-[var(--primary)]/10 rounded-lg shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{slot.time}</span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[var(--foreground)]">
                    {slot.patient}
                  </h3>
                  {!slot.isFree && (
                    <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mt-0.5">
                      {slot.type === 'Online' ? (
                        <Video className="w-3.5 h-3.5 text-indigo-600" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span>{slot.location}</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                {slot.isFree ? (
                  <button className="text-xs font-medium text-[var(--primary)] hover:underline">
                    + Agendar nesta vaga
                  </button>
                ) : (
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    slot.status === 'Confirmada' ? 'bg-emerald-500/10 text-emerald-700' :
                    slot.status === 'Em andamento' ? 'bg-blue-500/10 text-blue-700' : 'bg-amber-500/10 text-amber-700'
                  }`}>
                    {slot.status}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
