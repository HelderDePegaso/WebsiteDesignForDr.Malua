'use client';

import React from 'react';
import { Briefcase, Plus, Edit3, Check } from 'lucide-react';

export default function ServicosPage() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[var(--primary)]" />
            <span>Serviços de Psicologia Oferecidos</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Definição das modalidades de consulta e abordagens terapêuticas do Dr. José Malua.
          </p>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-medium rounded-xl hover:opacity-90 transition-opacity cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>Adicionar Serviço</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { title: 'Psicoterapia Individual de Adultos', duration: '50 min', mode: 'Presencial / Online', description: 'Tratamento de ansiedade, depressão, luto, gestão de stress e desenvolvimento pessoal.' },
          { title: 'Consulta de Psicologia Clínica Online', duration: '50 min', mode: 'Vídeoconsulta WebRTC', description: 'Acompanhamento psicológico remoto com a mesma eficácia e confidencialidade da consulta presencial.' },
          { title: 'Acompanhamento do Stress e Burnout', duration: '50 min', mode: 'Presencial / Online', description: 'Estratégias específicas para recuperação de exaustão emocional e burnout profissional.' },
        ].map((srv, idx) => (
          <div key={idx} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">{srv.mode}</span>
              <span className="text-xs font-mono font-medium text-[var(--muted-foreground)]">{srv.duration}</span>
            </div>
            <h3 className="text-base font-serif font-bold text-[var(--foreground)]">{srv.title}</h3>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">{srv.description}</p>
            <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
              <span className="text-emerald-600 font-medium flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Ativo no site</span>
              <button className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--foreground)]"><Edit3 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
