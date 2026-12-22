'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Lock, User, Eye, EyeOff, Loader2, AlertCircle, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim()) {
      setError('Por favor, introduza o seu e-mail ou número de telemóvel.');
      return;
    }

    if (!password) {
      setError('Por favor, introduza a sua palavra-passe.');
      return;
    }

    setLoading(true);

    try {
      const redirectTo = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('redirect')
        : null;
      const res = await login(identifier.trim(), password, redirectTo);
      if (!res.success) {
        setError(res.message || 'Credenciais inválidas. Verifique os dados e tente novamente.');
      }
    } catch {
      setError('Erro de ligação ao servidor. Tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };

  const fillDevAccount = (devEmail: string) => {
    setIdentifier(devEmail);
    setPassword('dev.123');
    setError(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[var(--background)] to-[var(--secondary)]/20">
      <div className="w-full max-w-md bg-[var(--background)] border border-[var(--border)] rounded-2xl p-8 shadow-xl backdrop-blur-md">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-[var(--foreground)] tracking-tight">
            Iniciar Sessão
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Aceda à sua área pessoal na clínica Dr. José Malua
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm flex items-start gap-3 animate-fadeIn">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Single Identifier Field */}
          <div>
            <label htmlFor="identifier" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-2">
              E-mail ou Telemóvel
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <User className="w-4 h-4" />
              </div>
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ex: paciente@dev.com ou +351912345678"
                disabled={loading}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50"
                autoComplete="username"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Palavra-passe
              </label>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading}
                className="w-full pl-10 pr-10 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-[var(--primary)] hover:opacity-95 text-[var(--primary-foreground)] font-medium text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>A autenticar...</span>
              </>
            ) : (
              <span>Entrar</span>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="mt-6 text-center pt-6 border-t border-[var(--border)]">
          <p className="text-sm text-[var(--muted-foreground)]">
            Ainda não tem conta?{' '}
            <Link href="/register" className="font-semibold text-[var(--primary)] hover:underline transition-all">
              Criar conta
            </Link>
          </p>
        </div>

        {/* Dev Accounts Shortcut Banner */}
        <div className="mt-6 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-1.5 font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Contas de Desenvolvimento Rápidas:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDevAccount('admin@dev.com')}
              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
            >
              Admin (admin@dev.com)
            </button>
            <button
              type="button"
              onClick={() => fillDevAccount('paciente@dev.com')}
              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 rounded-md text-[11px] font-medium transition-colors cursor-pointer"
            >
              Paciente (paciente@dev.com)
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
