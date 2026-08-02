'use client';

import React, { useState } from 'react';
import { UserCheck, Save, MapPin, Phone, Mail, Award, CheckCircle2 } from 'lucide-react';

export default function PerfilProfissionalPage() {
  const [saved, setSaved] = useState(false);
  const [formData, setFormData] = useState({
    fullName: 'Dr. José Domingos Malua',
    oppNumber: '002325',
    email: 'info.geral@maluapsi.com',
    phoneNumber: '+244 956 042 037',
    address: 'Luanda, Angola',
    bio: 'Psicólogo Clínico, Criminal, Jurídico e Forense sediado em Luanda. Perito Judicial, Terapeuta do Esquema e Consultor em Saúde Mental. Especializado no acompanhamento de adultos, casais, famílias e perícias forenses.',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[var(--primary)]" />
            <span>Perfil Profissional do Doutor</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Edição dos dados públicos e de contacto exibidos aos pacientes e na plataforma MALUAPSI.
          </p>
        </div>

        {saved && (
          <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-700 text-xs font-semibold flex items-center gap-1.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Perfil guardado com sucesso!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 shadow-xs space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">Nome Profissional</label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">Cédula OPP (Ordem dos Psicólogos)</label>
            <div className="relative">
              <Award className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="text"
                value={formData.oppNumber}
                onChange={(e) => setFormData({ ...formData, oppNumber: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">E-mail Profissional</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">Telemóvel / WhatsApp</label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="text"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">Localização do Consultório</label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">Biografia & Apresentação Clínica</label>
          <textarea
            rows={4}
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            className="w-full p-4 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
          />
        </div>

        <div className="pt-4 border-t border-[var(--border)] flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[var(--primary)] text-white font-medium text-sm rounded-xl hover:opacity-95 shadow-md transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Alterações</span>
          </button>
        </div>
      </form>
    </div>
  );
}
