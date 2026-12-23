'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { User, Mail, Phone, Lock, Eye, EyeOff, Loader2, AlertCircle, UserPlus, CheckCircle2 } from 'lucide-react';
import { isValidEmail, isValidPhone } from '@/lib/auth/identifier';

export default function RegisterPage() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Real-time validation status
  const isEmailValid = !email || isValidEmail(email);
  const isPhoneValid = !phoneNumber || isValidPhone(phoneNumber);
  const passwordsMatch = !confirmPassword || password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Por favor, indique o seu nome completo.');
      return;
    }

    if (email.trim() && !isValidEmail(email)) {
      setError('Por favor, introduza um endereço de e-mail válido.');
      return;
    }

    if (!phoneNumber.trim() || !isValidPhone(phoneNumber)) {
      setError('Por favor, introduza um número de telemóvel válido.');
      return;
    }

    if (!password || password.length < 6) {
      setError('A palavra-passe deve conter pelo menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As palavras-passe não coincidem.');
      return;
    }

    setLoading(true);

    try {
      const res = await register({
        fullName: fullName.trim(),
        email: email.trim() || undefined,
        phoneNumber: phoneNumber.trim(),
        password,
        confirmPassword,
      });

      if (!res.success) {
        setError(res.message || 'Erro ao registrar conta.');
      }
    } catch {
      setError('Erro de ligação ao servidor. Tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[var(--background)] to-[var(--secondary)]/20">
      <div className="w-full max-w-md bg-[var(--background)] border border-[var(--border)] rounded-2xl p-8 shadow-xl backdrop-blur-md">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] mb-3">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-[var(--foreground)] tracking-tight">
            Criar Conta
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Registe-se para gerir as suas consultas clínicas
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
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Full Name */}
          <div>
            <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-1.5">
              Nome Completo
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <User className="w-4 h-4" />
              </div>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ex: Maria Silva"
                disabled={loading}
                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50"
                required
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Endereço de E-mail (opcional)
              </label>
              {!isEmailValid && (
                <span className="text-[11px] text-red-500 font-medium">E-mail inválido</span>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ex: maria.silva@exemplo.com"
                disabled={loading}
                className={`w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50 ${
                  !isEmailValid ? 'border-red-500 focus:ring-red-500/40' : 'border-[var(--border)]'
                }`}
              />
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="phoneNumber" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Número de Telemóvel
              </label>
              {!isPhoneValid && (
                <span className="text-[11px] text-red-500 font-medium">Telemóvel inválido</span>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <Phone className="w-4 h-4" />
              </div>
              <input
                id="phoneNumber"
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{7,15}"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="ex: 351912345678 (apenas algarismos)"
                disabled={loading}
                className={`w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50 ${
                  !isPhoneValid ? 'border-red-500 focus:ring-red-500/40' : 'border-[var(--border)]'
                }`}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] mb-1.5">
              Palavra-passe
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                disabled={loading}
                className="w-full pl-10 pr-10 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="confirmPassword" className="block text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
                Confirmar Palavra-passe
              </label>
              {!passwordsMatch && (
                <span className="text-[11px] text-red-500 font-medium">As senhas não coincidem</span>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted-foreground)]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a palavra-passe"
                disabled={loading}
                className={`w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all disabled:opacity-50 ${
                  !passwordsMatch ? 'border-red-500 focus:ring-red-500/40' : 'border-[var(--border)]'
                }`}
                required
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !isEmailValid || !isPhoneValid || !passwordsMatch}
            className="w-full py-3 px-4 bg-[var(--primary)] hover:opacity-95 text-[var(--primary-foreground)] font-medium text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-6"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>A criar conta...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Criar Conta</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="mt-6 text-center pt-6 border-t border-[var(--border)]">
          <p className="text-sm text-[var(--muted-foreground)]">
            Já possui uma conta?{' '}
            <Link href="/login" className="font-semibold text-[var(--primary)] hover:underline transition-all">
              Entrar
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
