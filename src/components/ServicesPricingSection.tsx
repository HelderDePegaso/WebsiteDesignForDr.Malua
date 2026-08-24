'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, PackageSearch, RefreshCw, X } from 'lucide-react';

// ── Types ────────────────────────────────────────────────────────────────────

interface ServiceArea {
  id: string;
  name: string;
  description: string | null;
  priceKz: number | null;
  duration: string | null;
  tag: string | null;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number | null): string {
  if (price === null) return '—';
  return new Intl.NumberFormat('pt-PT', { style: 'decimal' }).format(price) + ' Kz';
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function PricingRowSkeleton() {
  return (
    <div className="p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-pulse">
      <div className="flex items-start gap-4 flex-1">
        <div className="w-9 h-6 rounded-md bg-[var(--border)]" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-48 rounded bg-[var(--border)]" />
          <div className="h-3 w-72 rounded bg-[var(--border)] opacity-60" />
        </div>
      </div>
      <div className="flex items-center gap-4 self-end md:self-auto">
        <div className="h-6 w-20 rounded-lg bg-[var(--border)]" />
        <div className="h-5 w-28 rounded bg-[var(--border)]" />
      </div>
    </div>
  );
}

// ── Error Alert Modal ─────────────────────────────────────────────────────────

interface ErrorModalProps {
  message: string;
  onClose: () => void;
  onRetry: () => void;
}

function ErrorModal({ message, onClose, onRetry }: ErrorModalProps) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[var(--card)] border border-red-500/30 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--border)] bg-red-500/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--foreground)]">Erro ao carregar serviços</h2>
              <p className="text-[11px] text-[var(--muted-foreground)]">Não foi possível obter a tabela de preços</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--secondary)] transition-colors text-[var(--muted-foreground)]"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-[var(--muted-foreground)] leading-relaxed bg-[var(--secondary)] border border-[var(--border)] rounded-xl px-4 py-3 font-mono">
            {message}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Verifique a sua ligação à internet ou tente novamente em alguns instantes. Se o problema persistir, contacte o consultório diretamente.
          </p>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 pt-0">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-medium text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors"
          >
            Fechar
          </button>
          <button
            onClick={() => { onClose(); onRetry(); }}
            className="flex-1 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Tentar novamente
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="py-16 flex flex-col items-center justify-center text-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center">
        <PackageSearch className="w-7 h-7 text-[var(--primary)]/50" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[var(--foreground)]">Sem serviços de momento</p>
        <p className="text-xs text-[var(--muted-foreground)] mt-1 max-w-xs">
          A tabela de preços está a ser atualizada. Por favor, contacte o consultório para informação atualizada.
        </p>
      </div>
      <a
        href="#contacto"
        className="text-xs font-semibold text-[var(--primary)] hover:underline"
      >
        Contactar consultório →
      </a>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ServicesPricingSection() {
  const [services, setServices] = useState<ServiceArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showErrorModal, setShowErrorModal] = useState(false);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/services', { cache: 'no-store' });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || `HTTP ${res.status} — Erro desconhecido`);
      }

      setServices(json.data ?? []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao obter serviços';
      setErrorMsg(msg);
      setShowErrorModal(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  return (
    <>
      {/* Error modal */}
      {showErrorModal && errorMsg && (
        <ErrorModal
          message={errorMsg}
          onClose={() => setShowErrorModal(false)}
          onRetry={fetchServices}
        />
      )}

      {/* ── TABELA DE SERVIÇOS E PREÇOS ── */}
      <section id="precos" className="py-24 md:py-32 bg-[var(--card)] border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs tracking-[0.2em] uppercase text-[var(--accent)] font-semibold">
              MALUAPSI · Tabela Oficial 2025
            </span>
            <h2 className="font-[family-name:var(--font-fraunces)] font-light text-3xl md:text-4xl text-[var(--primary)] mt-3 mb-4">
              Tabela de Serviços e Preços (Kz)
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
              Todos os valores expressos em Kwanzas (Kz). Confidencialidade e sigilo profissional garantidos em todos os serviços.
            </p>
          </div>

          <div className="bg-[var(--background)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-md">
            <div className="divide-y divide-[var(--border)]">
              {loading ? (
                /* Skeleton rows */
                Array.from({ length: 6 }).map((_, i) => (
                  <PricingRowSkeleton key={i} />
                ))
              ) : errorMsg && services.length === 0 ? (
                /* Error state – modal already shown, show inline fallback too */
                <div className="p-8 text-center space-y-3">
                  <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
                  <p className="text-sm font-medium text-[var(--foreground)]">Não foi possível carregar os serviços</p>
                  <button
                    onClick={fetchServices}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Tentar novamente
                  </button>
                </div>
              ) : services.length === 0 ? (
                <EmptyState />
              ) : (
                services.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-[var(--secondary)]/30 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <span className="text-xs font-mono font-bold text-[var(--accent)] bg-[var(--primary)]/5 px-2.5 py-1 rounded-md shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-[var(--foreground)]">{item.name}</h3>
                          {item.tag && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300">
                              {item.tag}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{item.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-6 self-end md:self-auto shrink-0 border-t md:border-t-0 border-[var(--border)] pt-3 md:pt-0 w-full md:w-auto justify-between md:justify-end">
                      {item.duration && (
                        <span className="text-xs font-mono text-[var(--muted-foreground)] bg-[var(--card)] px-3 py-1 rounded-lg border border-[var(--border)]">
                          {item.duration}
                        </span>
                      )}
                      <span className="text-base font-serif font-bold text-[var(--primary)]">
                        {formatPrice(item.priceKz)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-8 p-4 rounded-xl bg-[var(--secondary)] border border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--muted-foreground)]">
            <p>• Preços sujeitos a atualização. Pacotes especiais disponíveis mediante consulta prévia.</p>
            <a href="#contacto" className="font-semibold text-[var(--primary)] hover:underline shrink-0">
              Solicitar Orçamento / Informações →
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
