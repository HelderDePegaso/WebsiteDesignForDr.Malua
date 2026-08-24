'use client';

import React, { useState } from 'react';
import {
  ShieldCheck, Lock, Key, CheckCircle2, AlertCircle, Loader2
} from 'lucide-react';
import { useMutation } from '@/hooks/useFetch';

export default function SegurancaPage() {
  const { mutate, loading } = useMutation<unknown, { success: boolean; message?: string }>();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessMsg(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setValidationError('Por favor preencha todos os campos de palavra-passe.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setValidationError('A nova palavra-passe e a confirmação não coincidem.');
      return;
    }

    if (newPassword.length < 6) {
      setValidationError('A nova palavra-passe deve ter pelo menos 6 caracteres.');
      return;
    }

    const result = await mutate('/api/admin/configuracoes/seguranca', 'POST', {
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (result && result.success) {
      setSuccessMsg('Palavra-passe alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccessMsg(null), 4000);
    } else {
      setValidationError(result?.message || 'Erro ao alterar a palavra-passe. Verifique a palavra-passe atual.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[var(--primary)]" />
          <span>Segurança da Conta do Doutor</span>
        </h1>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Alteração de palavra-passe, credenciais de acesso e segurança da conta clínica.
        </p>
      </div>

      {/* Success alert */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Password Change Form */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-6">
        <div className="border-b border-[var(--border)] pb-4">
          <h2 className="text-sm font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--primary)]" />
            <span>Alterar Palavra-passe</span>
          </h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            A nova palavra-passe será encriptada e atualizada na base de dados.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
          {validationError && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5">
              Palavra-passe Atual <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Key className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Introduza a palavra-passe atual"
                className="w-full pl-9 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5">
              Nova Palavra-passe <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                className="w-full pl-9 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5">
              Confirmar Nova Palavra-passe <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-[var(--muted-foreground)]" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova palavra-passe"
                className="w-full pl-9 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
                required
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
              <span>Atualizar Palavra-passe</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
