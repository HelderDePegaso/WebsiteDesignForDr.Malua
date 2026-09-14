'use client';

import React from 'react';
import { AlertTriangle, Camera, Mic, RefreshCw, ShieldAlert } from 'lucide-react';

interface DevicePermissionErrorProps {
  errorType: 'permission-denied' | 'device-not-found' | 'generic';
  onRetry: () => void;
}

export function DevicePermissionError({ errorType, onRetry }: DevicePermissionErrorProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-zinc-900 border border-zinc-800 rounded-2xl text-center max-w-md mx-auto my-auto shadow-2xl">
      <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center justify-center mb-4">
        {errorType === 'permission-denied' ? (
          <ShieldAlert className="w-8 h-8" />
        ) : (
          <AlertTriangle className="w-8 h-8" />
        )}
      </div>

      <h3 className="text-lg font-serif font-bold text-white mb-2">
        {errorType === 'permission-denied'
          ? 'Acesso à Câmara / Microfone Bloqueado'
          : errorType === 'device-not-found'
          ? 'Câmara ou Microfone Não Encontrado'
          : 'Falha ao Aceder aos Dispositivos de Mídia'}
      </h3>

      <p className="text-xs text-zinc-400 leading-relaxed mb-6">
        {errorType === 'permission-denied' ? (
          <>
            O navegador bloqueou o acesso à sua câmara ou microfone. Para continuar na consulta online,
            clique no ícone de <b>cadeado 🔒 ou permissões</b> na barra de endereço do seu navegador e autorize o acesso.
          </>
        ) : (
          <>
            Certifique-se de que a câmara e o microfone estão bem ligados ao computador e não estão a ser utilizados por outra aplicação (Zoom, Teams, Skype).
          </>
        )}
      </p>

      <div className="flex items-center gap-3 w-full">
        <button
          onClick={onRetry}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Tentar Novamente</span>
        </button>
      </div>

      <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-center gap-4 text-[11px] text-zinc-500">
        <span className="flex items-center gap-1">
          <Camera className="w-3.5 h-3.5 text-zinc-400" /> Câmara
        </span>
        <span className="flex items-center gap-1">
          <Mic className="w-3.5 h-3.5 text-zinc-400" /> Microfone
        </span>
      </div>
    </div>
  );
}
