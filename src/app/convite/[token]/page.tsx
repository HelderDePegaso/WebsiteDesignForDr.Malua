'use client';

import { FormEvent, use, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LockKeyhole, Loader2, Phone, ShieldCheck } from 'lucide-react';

interface PageProps {
  params: Promise<{ token: string }>;
}

export default function CallInvitePage({ params }: PageProps) {
  const { token } = use(params);
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/call-invites/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, phone, code }),
      });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.destination !== 'string') {
        throw new Error(result.message || 'Não foi possível validar o convite.');
      }
      router.replace(result.destination);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Erro ao validar convite.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-7 shadow-lg">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)]">Aceder à chamada</h1>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            Confirme o telefone associado ao convite e introduza o código fornecido pelo profissional.
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Telefone</span>
          <span className="relative block">
            <Phone className="absolute left-3 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
            <input
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Opcional para convites anónimos"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] py-2.5 pl-10 pr-3 text-sm"
            />
          </span>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">Código de acesso</span>
          <span className="relative block">
            <LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-[var(--muted-foreground)]" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] py-2.5 pl-10 pr-3 text-sm tracking-[0.3em]"
            />
          </span>
        </label>

        {error && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-700">{error}</p>}

        <p className="text-center text-xs text-[var(--muted-foreground)]">
          Este convite exige uma conta associada?{' '}
          <Link href={`/login?redirect=${encodeURIComponent(`/convite/${token}`)}`} className="font-semibold text-emerald-700 underline">
            Inicie sessão
          </Link>
        </p>

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
          Validar e entrar
        </button>
        <p className="text-center text-[11px] text-[var(--muted-foreground)]">O convite expira após cinco minutos e só pode ser usado uma vez.</p>
      </form>
    </main>
  );
}
