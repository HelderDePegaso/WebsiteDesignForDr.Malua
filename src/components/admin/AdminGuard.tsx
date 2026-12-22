'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { UserRole } from '@prisma/client';

interface AdminGuardProps {
  children: React.ReactNode;
}

/**
 * Client-side admin guard — second line of defence after middleware.
 * Shows a loading spinner while auth is being verified, and redirects
 * non-admin users before rendering any admin UI.
 */
export default function AdminGuard({ children }: AdminGuardProps) {
  const { isAuthenticated, user, loading } = useAuth();
  const hasClinicalAccess = user?.role === UserRole.ADMIN || user?.role === UserRole.PSYCHOLOGIST;
  const router = useRouter();

  useEffect(() => {
    if (loading) return; // Wait for auth check to finish

    if (!isAuthenticated) {
      router.replace('/login?redirect=/admin');
      return;
    }

    if (!hasClinicalAccess) {
      router.replace('/?erro=acesso-negado');
    }
  }, [loading, isAuthenticated, hasClinicalAccess, router]);

  // While auth is being checked or redirecting, show a full-screen spinner
  if (loading || !isAuthenticated || !hasClinicalAccess) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--background)] gap-4">
        <div className="flex items-center gap-3 text-[var(--primary)]">
          <ShieldCheck className="w-8 h-8 animate-pulse" />
          <Loader2 className="w-6 h-6 animate-spin text-[var(--muted-foreground)]" />
        </div>
        <p className="text-sm font-medium text-[var(--muted-foreground)]">
          {!isAuthenticated ? 'Sessão expirada ou inválida. A redirecionar para o login…' : 'A verificar credenciais de acesso…'}
        </p>
      </div>
    );
  }

  // Authenticated admin — render the protected content
  return <>{children}</>;
}
