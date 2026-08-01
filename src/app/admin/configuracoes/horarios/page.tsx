'use client';

import React from 'react';
import { Clock, Save } from 'lucide-react';

export default function HorariosPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <Clock className="w-5 h-5 text-[var(--primary)]" />
          <span>Horários de Atendimento Semanal</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Definição dos blocos de horário para consultas presenciais e online por dia da semana.
        </p>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        {['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'].map((day, idx) => (
          <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
            <span className="font-semibold text-[var(--foreground)]">{day}</span>
            <div className="flex items-center gap-3">
              <span>09:00 - 13:00</span>
              <span>•</span>
              <span>14:00 - 19:00</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 text-[10px] font-bold">Ativo</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
