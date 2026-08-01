'use client';

import React from 'react';
import { Sliders, Save } from 'lucide-react';

export default function PreferenciasPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[var(--primary)]" />
          <span>Preferências do Sistema Clínico</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Ajustes gerais de idioma, fuso horário, formato de datas e comportamento do dashboard.
        </p>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4 text-xs">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <span className="font-semibold text-[var(--foreground)]">Fuso Horário Clínico</span>
          <span className="font-mono text-[var(--muted-foreground)]">Europe/Lisbon (GMT+1)</span>
        </div>
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <span className="font-semibold text-[var(--foreground)]">Duração Padrão da Sessão</span>
          <span className="font-mono text-[var(--muted-foreground)]">50 Minutos</span>
        </div>
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
          <span className="font-semibold text-[var(--foreground)]">Intervalo Mínimo entre Sessões</span>
          <span className="font-mono text-[var(--muted-foreground)]">10 Minutos</span>
        </div>
      </div>
    </div>
  );
}
