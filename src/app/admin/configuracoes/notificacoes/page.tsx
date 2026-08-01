'use client';

import React from 'react';
import { Bell, Save } from 'lucide-react';

export default function NotificacoesPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <Bell className="w-5 h-5 text-[var(--primary)]" />
          <span>Configuração de Notificações & Lembretes</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Regras de envio automático de alertas por SMS e E-mail para o Dr. Malua e para os pacientes.
        </p>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        {[
          { title: 'Lembrete de Consulta por E-mail (24h antes)', active: true },
          { title: 'Lembrete por SMS ao Paciente (2h antes)', active: true },
          { title: 'Notificação de Nova Solicitação de Consulta', active: true },
          { title: 'Alerta de Cancelamento de Sessão', active: true },
        ].map((item, idx) => (
          <div key={idx} className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs">
            <span className="font-semibold text-[var(--foreground)]">{item.title}</span>
            <input type="checkbox" defaultChecked={item.active} className="w-4 h-4 accent-[var(--primary)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
