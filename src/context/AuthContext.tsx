'use client';

import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { UserRole } from '@prisma/client';
import { PublicUser, RegisterInput } from '@/lib/auth/types';

interface AuthContextType {
  user: PublicUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (identifier: string, password: string, redirectTo?: string | null) => Promise<{ success: boolean; message?: string }>;
  register: (data: RegisterInput) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        headers: { 'Cache-Control': 'no-cache' },
      });

      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (identifier: string, password: string, redirectTo?: string | null) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, message: data.message || 'Credenciais inválidas' };
      }

      setUser(data.user);

      const allowedRedirect = redirectTo?.startsWith('/')
        && !redirectTo.startsWith('//')
        && (data.user.role === UserRole.PATIENT
          ? redirectTo.startsWith('/patient/') || redirectTo.startsWith('/convite/')
          : redirectTo.startsWith('/admin/'));
      const destination = redirectTo && allowedRedirect
        ? redirectTo
        : data.user.role === UserRole.PATIENT
          ? '/patient'
          : data.user.role === UserRole.PSYCHOLOGIST
            ? '/admin/atendimento-online'
            : '/admin';
      router.push(destination);

      router.refresh();
      return { success: true };
    } catch {
      return { success: false, message: 'Ocorreu um erro ao comunicar com o servidor.' };
    }
  };

  const register = async (inputData: RegisterInput) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, message: data.message || 'Erro ao registrar conta.' };
      }

      setUser(data.user);

      router.push('/patient');
      router.refresh();

      return { success: true };
    } catch {
      return { success: false, message: 'Ocorreu um erro ao comunicar com o servidor.' };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      setUser(null);
      router.push('/login');
      router.refresh();
    }
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === UserRole.ADMIN;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        isAdmin,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
