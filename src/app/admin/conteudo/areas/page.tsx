'use client';

import React from 'react';
import { Sparkles, Plus, Edit3 } from 'lucide-react';

export default function AreasPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--primary)]" />
            <span>Áreas de Atendimento Clínico</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Especialidades e problemas clínicos intervencionados pelo Dr. José Malua.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-medium rounded-xl hover:opacity-90 transition-opacity cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>Nova Área</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { name: 'Perturbações de Ansiedade', count: '14 pacientes' },
          { name: 'Depressão & Humor', count: '8 pacientes' },
          { name: 'Gestão de Stress e Burnout', count: '5 pacientes' },
          { name: 'Luto & Transições de Vida', count: '3 pacientes' },
          { name: 'Fobia Social e Pânico', count: '4 pacientes' },
          { name: 'Desenvolvimento Pessoal', count: '6 pacientes' },
        ].map((area, idx) => (
          <div key={idx} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-sm font-serif font-bold text-[var(--foreground)]">{area.name}</h3>
              <span className="text-[11px] text-[var(--muted-foreground)]">{area.count}</span>
            </div>
            <button className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--foreground)]"><Edit3 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
