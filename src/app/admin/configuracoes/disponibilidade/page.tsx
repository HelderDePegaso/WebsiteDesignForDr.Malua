'use client';

import React from 'react';
import { CalendarCheck, Save } from 'lucide-react';

export default function DisponibilidadePage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-[var(--primary)]" />
          <span>Gestão de Disponibilidade & Férias</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Configuração de bloqueio de datas, períodos de férias e exceções na agenda do Dr. Malua.
        </p>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-serif font-bold text-[var(--foreground)]">Bloqueio de Dias Específicos</h2>
        <p className="text-xs text-[var(--muted-foreground)]">Adicione datas em que o consultório estará encerrado.</p>
        
        <div className="flex gap-3">
          <input type="date" className="px-4 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs" />
          <button className="px-4 py-2 bg-[var(--primary)] text-white text-xs font-medium rounded-xl">Adicionar Bloqueio</button>
        </div>
      </div>
    </div>
  );
}
