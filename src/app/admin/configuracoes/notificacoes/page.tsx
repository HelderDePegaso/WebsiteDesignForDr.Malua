'use client';

import React, { useState } from 'react';
import {
  Bell, CheckCircle2, AlertCircle, Loader2, RefreshCw, Inbox, CheckCheck, Clock
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificacoesPage() {
  const { data: notifications, loading, error, refetch } = useFetch<NotificationItem[]>('/api/admin/configuracoes/notificacoes');
  const { mutate: sendMutation, loading: mutationLoading } = useMutation<unknown, { success: boolean; message?: string }>();

  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const markAsRead = async (id: string) => {
    const result = await sendMutation('/api/admin/configuracoes/notificacoes', 'PATCH', { notificationId: id });
    if (result) refetch();
  };

  const markAllRead = async () => {
    const result = await sendMutation('/api/admin/configuracoes/notificacoes', 'PATCH', { markAllRead: true });
    if (result) {
      setSuccessMsg('Todas as notificações foram marcadas como lidas.');
      refetch();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'N/A';
    }
  };

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[var(--primary)]" />
            <span>Notificações &amp; Alertas do Sistema</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Histórico de notificações clínicas, agendamentos e alertas do consultório do Dr. Malua.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            disabled={mutationLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20 text-xs font-semibold rounded-xl hover:bg-[var(--primary)] hover:text-white transition-all cursor-pointer shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Marcar todas como lidas</span>
          </button>
        )}
      </div>

      {/* Success alert */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>Erro ao carregar notificações: {error}</span>
          </div>
          <button onClick={refetch} className="underline cursor-pointer flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Tentar novamente
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-[var(--card)] border border-[var(--border)]" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && notifications && notifications.length === 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-12 text-center space-y-2">
          <Inbox className="w-8 h-8 text-[var(--muted-foreground)] mx-auto opacity-50" />
          <h3 className="text-sm font-serif font-bold text-[var(--foreground)]">Sem Notificações Recentes</h3>
          <p className="text-xs text-[var(--muted-foreground)]">Não existem notificações pendentes ou alertas registados no sistema.</p>
        </div>
      )}

      {/* Notifications List */}
      {!loading && !error && notifications && notifications.length > 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-serif font-bold text-[var(--foreground)]">Últimas Notificações ({notifications.length})</h2>
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700">
                {unreadCount} não lida(s)
              </span>
            )}
          </div>

          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${
                n.isRead
                  ? 'bg-[var(--background)] border-[var(--border)] opacity-70'
                  : 'bg-[var(--primary)]/5 border-[var(--primary)]/20 shadow-xs'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[var(--primary)] shrink-0" />}
                  <h3 className="text-xs font-semibold text-[var(--foreground)]">{n.title}</h3>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">{n.message}</p>
                <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)] font-mono pt-1">
                  <Clock className="w-3 h-3 text-[var(--primary)]" />
                  <span>{formatDate(n.createdAt)}</span>
                </div>
              </div>

              {!n.isRead && (
                <button
                  onClick={() => markAsRead(n.id)}
                  disabled={mutationLoading}
                  className="px-3 py-1 bg-[var(--background)] border border-[var(--border)] hover:bg-[var(--secondary)] text-[var(--foreground)] text-[10px] font-semibold rounded-lg shrink-0 cursor-pointer transition-colors"
                >
                  Marcar lida
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
