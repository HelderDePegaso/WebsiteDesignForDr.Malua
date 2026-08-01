'use client';

import React from 'react';
import { ShieldCheck, Lock, Key } from 'lucide-react';

export default function SegurancaPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[var(--primary)]" />
          <span>Segurança da Conta do Doutor</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Alteração de palavra-passe, tokens e definições de segurança clínica.
        </p>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-serif font-bold text-[var(--foreground)]">Alterar Palavra-passe</h2>
        <div className="space-y-3 max-w-md">
          <input type="password" placeholder="Palavra-passe Atual" className="w-full p-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs" />
          <input type="password" placeholder="Nova Palavra-passe" className="w-full p-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs" />
          <input type="password" placeholder="Confirmar Nova Palavra-passe" className="w-full p-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs" />
          <button className="px-5 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl">Atualizar Palavra-passe</button>
        </div>
      </div>
    </div>
  );
}
