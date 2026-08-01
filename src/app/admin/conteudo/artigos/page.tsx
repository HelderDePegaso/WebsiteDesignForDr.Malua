'use client';

import React from 'react';
import { BookOpen, Plus, Search, Edit3, Trash2, Eye } from 'lucide-react';

export default function ArtigosPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--primary)]" />
            <span>Gestão de Artigos & Publicações</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Gestão dos artigos de psicologia divulgados no site público do Dr. José Malua.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-medium rounded-xl hover:opacity-90 transition-opacity cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>Escrever Novo Artigo</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[
          { title: 'Como Reconhecer os Sinais de Ansiedade e Burnout no Trabalho', category: 'Ansiedade & Stress', date: '28 Julho 2026', views: 342, status: 'Publicado' },
          { title: 'Luto e Perda: O Processo de Reconstrução Emocional', category: 'Psicoterapia Adultos', date: '15 Julho 2026', views: 518, status: 'Publicado' },
          { title: 'A Importância da Terapia Cognitivo-Comportamental na Depressão', category: 'Abordagem Clínica', date: '02 Junho 2026', views: 890, status: 'Publicado' },
        ].map((art, idx) => (
          <div key={idx} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="px-2 py-0.5 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] font-semibold">{art.category}</span>
                <span className="text-[var(--muted-foreground)]">{art.date}</span>
              </div>
              <h3 className="text-sm font-serif font-bold text-[var(--foreground)] leading-snug">{art.title}</h3>
            </div>

            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted-foreground)]">
              <span className="flex items-center gap-1 text-[11px]"><Eye className="w-3.5 h-3.5 text-[var(--primary)]" /> {art.views} leituras</span>
              <div className="flex items-center gap-2">
                <button className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--foreground)]"><Edit3 className="w-4 h-4" /></button>
                <button className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
