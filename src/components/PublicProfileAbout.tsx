'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { ArrowRight, CheckCircle2, MessageCircle, WifiOff, RefreshCw } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface PublicProfile {
  fullName: string;
  email: string | null;
  phone: string | null;
  professionalTitle: string | null;
  bio: string | null;
  licenseNumber: string | null;
  profilePhotoUrl: string | null;
  publicContact: string | null;
  socialLinks: Record<string, string> | null;
}

type FetchState =
  | { status: 'loading' }
  | { status: 'success'; data: PublicProfile }
  | { status: 'error'; message: string };

// ── Shared hook ───────────────────────────────────────────────────────────────

function usePublicProfile() {
  const [state, setState] = useState<FetchState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const res = await fetch('/api/profile');
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || `Erro ${res.status} ao carregar perfil`);
      }
      setState({ status: 'success', data: json.data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Não foi possível carregar as informações de contacto.';
      setState({ status: 'error', message });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { state, retry: load };
}

// ── Shared error block ────────────────────────────────────────────────────────

function InlineError({
  message,
  onRetry,
  className = '',
}: {
  message: string;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-start gap-3 p-5 rounded-2xl border border-red-500/20 bg-red-500/5 ${className}`}
    >
      <div className="flex items-center gap-2 text-red-600">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span className="text-xs font-semibold">Sem ligação ao servidor</span>
      </div>
      <p className="text-[11px] text-[var(--muted-foreground)] leading-relaxed font-mono">
        {message}
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Tentar novamente
      </button>
    </div>
  );
}

// ── Skeletons ─────────────────────────────────────────────────────────────────

function AboutTextSkeleton() {
  return (
    <div className="md:col-span-7 animate-pulse space-y-4">
      <div className="h-3 w-24 rounded bg-[var(--border)]" />
      <div className="h-10 w-4/5 rounded bg-[var(--border)]" />
      <div className="h-16 w-full rounded bg-[var(--border)] opacity-70" />
      <div className="h-4 w-full rounded bg-[var(--border)] opacity-60" />
      <div className="h-4 w-5/6 rounded bg-[var(--border)] opacity-50" />
      <div className="grid grid-cols-2 gap-3 pt-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-4 rounded bg-[var(--border)] opacity-40" />
        ))}
      </div>
    </div>
  );
}

function ContactSkeleton() {
  return (
    <div className="md:col-span-5 animate-pulse space-y-4">
      <div className="h-3 w-28 rounded bg-[var(--border)]" />
      <div className="h-9 w-4/5 rounded bg-[var(--border)]" />
      <div className="h-4 w-full rounded bg-[var(--border)] opacity-60" />
      <div className="h-20 rounded-xl bg-[var(--border)] opacity-50" />
      <div className="h-20 rounded-xl bg-[var(--border)] opacity-40" />
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

/**
 * Dynamic text column for the "Sobre" section.
 */
export function AboutTextColumn() {
  const { state, retry } = usePublicProfile();

  if (state.status === 'loading') return <AboutTextSkeleton />;

  if (state.status === 'error') {
    return (
      <div className="md:col-span-7">
        <InlineError message={state.message} onRetry={retry} />
      </div>
    );
  }

  const p = state.data;

  return (
    <div className="md:col-span-7">
      <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">
        Sobre mim
      </span>
      <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl lg:text-5xl text-[var(--primary)] mt-3 mb-6 leading-tight">
        Por detrás de cada comportamento existe uma história.
      </h2>

      <blockquote className="border-l-4 border-[var(--accent)] pl-4 italic text-sm text-[var(--foreground)] mb-6">
        &ldquo;Cresci a observar pessoas. A perceber que por detrás de cada comportamento existe uma
        história, e que por detrás de cada história existe um ser humano que merece ser
        compreendido, não julgado.&rdquo;
      </blockquote>

      {p.bio && (
        <p className="text-sm text-[var(--muted-foreground)] leading-relaxed mb-4">{p.bio}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {[
          'Psicólogo Clínico, Criminal & Forense',
          'Terapeuta do Esquema & TCC',
          'Perito Judicial em Tribunais',
          'Consultor de Saúde Mental Comunitária',
          'Intervenção em Violência Doméstica & Género',
          'Educação Parental & Proteção da Criança',
        ].map((item) => (
          <div key={item} className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="text-xs font-medium text-[var(--foreground)]">{item}</span>
          </div>
        ))}
      </div>

      <a
        href="#contacto"
        className="inline-flex items-center gap-2 text-[var(--primary)] text-sm font-semibold border-b-2 border-[var(--primary)] pb-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
      >
        Agendar uma consulta com o Dr. Malua <ArrowRight size={14} />
      </a>
    </div>
  );
}

/**
 * Dynamic contact info column for the "Contacto" section.
 */
export function ContactInfoColumn() {
  const { state, retry } = usePublicProfile();

  if (state.status === 'loading') return <ContactSkeleton />;

  if (state.status === 'error') {
    return (
      <div className="md:col-span-5">
        <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">
          Contacto Directo
        </span>
        <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-6 leading-tight">
          Agende a sua consulta em Luanda ou Online
        </h2>
        <InlineError message={state.message} onRetry={retry} className="mt-2" />
      </div>
    );
  }

  const p = state.data;
  const phone = p.phone;
  const email = p.email;
  const whatsappNumber = phone?.replace(/\D/g, '') ?? '';

  return (
    <div className="md:col-span-5">
      <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">
        Contacto Directo
      </span>
      <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-6 leading-tight">
        Agende a sua consulta em Luanda ou Online
      </h2>
      <p className="text-xs text-[var(--muted-foreground)] leading-relaxed mb-6">
        Envie uma mensagem. Atendimento confidencial e personalizado para adultos, casais,
        famílias e apoio jurídico.
      </p>

      <div className="space-y-4 mb-8">
        {phone && (
          <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <div className="text-xs font-bold text-[var(--primary)] mb-1">
              WhatsApp &amp; Telemóvel
            </div>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-mono font-bold text-emerald-600 hover:underline flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              {phone}
            </a>
          </div>
        )}

        {email && (
          <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <div className="text-xs font-bold text-[var(--primary)] mb-1">E-mail Oficial</div>
            <p className="text-xs font-mono text-[var(--foreground)]">{email}</p>
          </div>
        )}

        {p.publicContact && (
          <div className="p-4 rounded-xl bg-[var(--background)] border border-[var(--border)]">
            <div className="text-xs font-bold text-[var(--primary)] mb-1">Localização</div>
            <p className="text-xs text-[var(--foreground)]">{p.publicContact}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * OPP license badge — hidden on error, shown only when data is available.
 */
export function OppBadge() {
  const { state } = usePublicProfile();

  // Don't render the badge if data isn't available
  if (state.status !== 'success') return null;

  const licenseNumber = state.data.licenseNumber;
  if (!licenseNumber) return null;

  return (
    <div className="absolute -bottom-5 -right-5 bg-[var(--primary)] text-[var(--primary-foreground)] p-5 rounded-2xl shadow-lg hidden md:block border border-[var(--border)]">
      <div className="font-[family-name:var(--font-fraunces)] text-2xl font-bold">
        OPP Nº {licenseNumber}
      </div>
      <div className="text-xs leading-tight mt-0.5 text-white/80">
        Ordem dos Psicólogos
        <br />
        Perito Judicial
      </div>
    </div>
  );
}
