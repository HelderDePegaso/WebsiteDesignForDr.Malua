'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  UserCheck, Save, MapPin, Phone, Mail, Award,
  CheckCircle2, Loader2, AlertTriangle, RefreshCw,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ProfileFormData {
  fullName: string;
  email: string;
  phone: string;
  professionalTitle: string;
  licenseNumber: string;
  bio: string;
  publicContact: string;
  profilePhotoUrl: string;
}

type SaveState = 'idle' | 'saving' | 'success' | 'error';

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-pulse">
      <div className="h-24 rounded-2xl bg-[var(--border)]" />
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-28 rounded bg-[var(--border)]" />
              <div className="h-10 rounded-xl bg-[var(--border)]" />
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-[var(--border)]" />
          <div className="h-10 rounded-xl bg-[var(--border)]" />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-40 rounded bg-[var(--border)]" />
          <div className="h-28 rounded-xl bg-[var(--border)]" />
        </div>
        <div className="flex justify-end">
          <div className="h-10 w-40 rounded-xl bg-[var(--border)]" />
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function PerfilProfissionalPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const [formData, setFormData] = useState<ProfileFormData>({
    fullName: '',
    email: '',
    phone: '',
    professionalTitle: '',
    licenseNumber: '',
    bio: '',
    publicContact: '',
    profilePhotoUrl: '',
  });

  // ── Load profile from API ─────────────────────────────────────────────────

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/admin/perfil');
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);

      const d = json.data;
      setFormData({
        fullName: d.fullName ?? '',
        email: d.email ?? '',
        phone: d.phone ?? '',
        professionalTitle: d.professionalTitle ?? '',
        licenseNumber: d.licenseNumber ?? '',
        bio: d.bio ?? '',
        publicContact: d.publicContact ?? '',
        profilePhotoUrl: d.profilePhotoUrl ?? '',
      });
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  // ── Save profile via API ──────────────────────────────────────────────────

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveState('saving');
    setSaveError(null);

    try {
      const res = await fetch('/api/admin/perfil', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          professionalTitle: formData.professionalTitle,
          licenseNumber: formData.licenseNumber,
          bio: formData.bio,
          publicContact: formData.publicContact,
          profilePhotoUrl: formData.profilePhotoUrl,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || `HTTP ${res.status}`);

      setSaveState('success');
      setTimeout(() => setSaveState('idle'), 3500);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao guardar perfil');
      setSaveState('error');
    }
  };

  const field = (key: keyof ProfileFormData) => ({
    value: formData[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFormData((prev) => ({ ...prev, [key]: e.target.value })),
  });

  // ── Loading state ──────────────────────────────────────────────────────────

  if (loading) return <ProfileSkeleton />;

  // ── Load error state ───────────────────────────────────────────────────────

  if (loadError) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-[var(--card)] border border-red-500/30 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--foreground)]">Não foi possível carregar o perfil</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1 font-mono">{loadError}</p>
          </div>
          <button
            onClick={loadProfile}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
          >
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  // ── Main form ──────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[var(--primary)]" />
            <span>Perfil Profissional do Doutor</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Edição dos dados públicos e de contacto exibidos aos pacientes e na plataforma MALUAPSI. As alterações são refletidas automaticamente na homepage.
          </p>
        </div>

        {/* Save status badge */}
        {saveState === 'success' && (
          <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-700 text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Perfil guardado com sucesso!</span>
          </div>
        )}
        {saveState === 'error' && (
          <div className="px-3 py-1.5 rounded-full bg-red-500/10 text-red-700 text-xs font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>Erro ao guardar</span>
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 shadow-xs space-y-6">

        {/* Save error inline */}
        {saveState === 'error' && saveError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-700 font-mono">
            {saveError}
          </div>
        )}

        {/* Row 1: name + title */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              Nome Profissional
            </label>
            <input
              type="text"
              required
              {...field('fullName')}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              Título Profissional
            </label>
            <input
              type="text"
              placeholder="Ex: Psicólogo Clínico & Perito Judicial"
              {...field('professionalTitle')}
              className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            />
          </div>
        </div>

        {/* Row 2: email + phone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              E-mail Profissional
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="email"
                {...field('email')}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              Telemóvel / WhatsApp
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{7,15}"
                {...field('phone')}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>
        </div>

        {/* Row 3: OPP + publicContact */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              Cédula OPP (Ordem dos Psicólogos)
            </label>
            <div className="relative">
              <Award className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="text"
                placeholder="Ex: 002325"
                {...field('licenseNumber')}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              Contacto Público (Morada / WhatsApp)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-[var(--muted-foreground)]" />
              <input
                type="text"
                placeholder="Ex: Luanda, Angola"
                {...field('publicContact')}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
              />
            </div>
          </div>
        </div>

        {/* Profile photo URL */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
            URL da Foto de Perfil
          </label>
          <input
            type="url"
            placeholder="https://..."
            {...field('profilePhotoUrl')}
            className="w-full px-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
          />
        </div>

        {/* Bio */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
            Biografia &amp; Apresentação Clínica
          </label>
          <textarea
            rows={5}
            {...field('bio')}
            placeholder="Descrição profissional exibida publicamente no site..."
            className="w-full p-4 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 resize-y"
          />
          <p className="text-[11px] text-[var(--muted-foreground)] mt-1">
            Este texto é exibido na secção "Sobre" da homepage pública.
          </p>
        </div>

        {/* Submit */}
        <div className="pt-4 border-t border-[var(--border)] flex justify-end">
          <button
            type="submit"
            disabled={saveState === 'saving'}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[var(--primary)] text-white font-medium text-sm rounded-xl hover:opacity-95 shadow-md transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saveState === 'saving' ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> A guardar...</>
            ) : (
              <><Save className="w-4 h-4" /> Guardar Alterações</>
            )}
          </button>
        </div>
      </form>

      {/* Info note */}
      <div className="bg-[var(--secondary)] border border-[var(--border)] rounded-xl p-4 text-xs text-[var(--muted-foreground)] flex items-start gap-2">
        <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
        <span>
          As alterações ao perfil são persistidas na base de dados e refletidas <strong>automaticamente</strong> na homepage pública (secções "Sobre" e "Contacto") sem necessidade de alterar código.
        </span>
      </div>
    </div>
  );
}
