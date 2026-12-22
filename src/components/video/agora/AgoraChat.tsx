'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { loadAgoraRtm, type AgoraRtmClient } from './agoraSdk';

interface ChatMessage {
  id: string;
  text: string;
  own: boolean;
}

export function AgoraChat({ appId, channel, token, userId }: {
  appId: string;
  channel: string;
  token: string;
  userId: string;
}) {
  const clientRef = useRef<AgoraRtmClient | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'reconnecting' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [sendError, setSendError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let client: AgoraRtmClient | undefined;
    let subscribed = false;

    async function connect() {
      try {
        setStatus('loading');
        const sdk = await loadAgoraRtm();
        if (disposed) return;
        client = new sdk.RTM(appId, userId);
        client.addEventListener('linkState', (event) => {
          if (disposed || !subscribed) return;
          if (event.currentState === 'CONNECTED') setStatus('ready');
          else if (event.currentState === 'FAILED') setStatus('error');
          else if (event.currentState !== 'IDLE') setStatus('reconnecting');
        });
        client.addEventListener('message', (event) => {
          if (disposed || event.publisher === userId || event.channelName !== channel || typeof event.message !== 'string') return;
          try {
            const payload: unknown = JSON.parse(event.message);
            if (!payload || typeof payload !== 'object' || !('id' in payload) || !('text' in payload)) return;
            if (typeof payload.id !== 'string' || typeof payload.text !== 'string' || payload.text.length > 2000) return;
            const message = { id: payload.id, text: payload.text, own: false };
            setMessages((previous) => previous.some((item) => item.id === message.id) ? previous : [...previous, message]);
          } catch {
            // Ignora mensagens que não pertencem ao formato do chat.
          }
        });
        await client.login({ token });
        if (disposed) {
          await client.logout().catch(() => {});
          return;
        }
        await client.subscribe(channel);
        if (disposed) {
          await client.logout().catch(() => {});
          return;
        }
        subscribed = true;
        clientRef.current = client;
        setStatus('ready');
      } catch {
        if (!disposed) setStatus('error');
        if (client) void client.logout().catch(() => {});
      }
    }

    void connect();
    return () => {
      disposed = true;
      clientRef.current = null;
      if (client) void client.logout().catch(() => {});
    };
  }, [appId, channel, token, userId, attempt]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !clientRef.current) return;
    const id = crypto.randomUUID();
    try {
      await clientRef.current.publish(channel, JSON.stringify({ id, text }));
      setMessages((previous) => [...previous, { id, text, own: true }]);
      setDraft('');
      setSendError(false);
    } catch {
      setSendError(true);
    }
  }

  return (
    <section className="flex min-h-0 flex-col gap-3 rounded-xl bg-zinc-900 p-4 text-white">
      <h3 className="font-semibold">Mensagens</h3>
      <div className="min-h-24 flex-1 space-y-2 overflow-y-auto" aria-live="polite">
        {messages.map((message) => (
          <p key={message.id} className="break-words rounded-lg bg-zinc-800 p-2 text-sm">
            <span className="block text-xs text-zinc-400">{message.own ? 'Você' : 'Participante'}</span>
            {message.text}
          </p>
        ))}
      </div>
      {status === 'loading' && <p className="text-xs text-zinc-400">A ligar às mensagens...</p>}
      {status === 'reconnecting' && <p role="status" className="text-xs text-amber-300">A restabelecer a ligação às mensagens...</p>}
      {status === 'error' && (
        <div className="space-y-2">
          <p role="alert" className="text-xs text-amber-300">Não foi possível utilizar as mensagens.</p>
          <button onClick={() => setAttempt((value) => value + 1)} className="rounded-lg bg-zinc-800 px-3 py-2 text-xs">Tentar novamente</button>
        </div>
      )}
      {sendError && <p role="alert" className="text-xs text-amber-300">A mensagem não foi enviada. Tente novamente.</p>}
      <form onSubmit={send} className="flex gap-2">
        <input aria-label="Mensagem" maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)}
          disabled={status !== 'ready'} className="min-w-0 flex-1 rounded-lg bg-zinc-800 px-3 py-2 text-sm" />
        <button disabled={status !== 'ready' || !draft.trim()} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm disabled:opacity-50">
          Enviar
        </button>
      </form>
    </section>
  );
}
