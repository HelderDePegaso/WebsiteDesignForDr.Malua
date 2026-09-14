'use client';

import React from 'react';
import { Mic, MicOff, Camera, CameraOff, Monitor, PhoneOff, Lock } from 'lucide-react';

interface CallControlsProps {
  micEnabled: boolean;
  cameraEnabled: boolean;
  screenSharingEnabled?: boolean;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare?: () => void;
  onLeaveCall: () => void;
  isOwner?: boolean;
}

export function CallControls({
  micEnabled,
  cameraEnabled,
  screenSharingEnabled = false,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onLeaveCall,
  isOwner = false,
}: CallControlsProps) {
  return (
    <div className="flex items-center justify-between bg-zinc-900/90 backdrop-blur-xl p-3 px-5 rounded-2xl border border-zinc-700/60 shadow-2xl w-full">
      {/* Left: Security badge */}
      <div className="hidden sm:flex items-center gap-2 text-xs text-emerald-400 font-medium">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>Encriptado E2E</span>
      </div>

      {/* Center: Main control buttons */}
      <div className="flex items-center gap-3 mx-auto sm:mx-0">
        {/* Mic toggle */}
        <button
          onClick={onToggleMic}
          className={`p-3 rounded-xl transition-all duration-200 cursor-pointer shadow-md ${
            micEnabled
              ? 'bg-zinc-800 text-white hover:bg-zinc-700 hover:scale-105 border border-zinc-700'
              : 'bg-red-500/90 text-white hover:bg-red-600 animate-pulse border border-red-400/50'
          }`}
          title={micEnabled ? 'Desativar Microfone' : 'Ativar Microfone'}
        >
          {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>

        {/* Camera toggle */}
        <button
          onClick={onToggleCamera}
          className={`p-3 rounded-xl transition-all duration-200 cursor-pointer shadow-md ${
            cameraEnabled
              ? 'bg-zinc-800 text-white hover:bg-zinc-700 hover:scale-105 border border-zinc-700'
              : 'bg-red-500/90 text-white hover:bg-red-600 border border-red-400/50'
          }`}
          title={cameraEnabled ? 'Desativar Câmara' : 'Ativar Câmara'}
        >
          {cameraEnabled ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
        </button>

        {/* Screen share toggle */}
        {onToggleScreenShare && (
          <button
            onClick={onToggleScreenShare}
            className={`p-3 rounded-xl transition-all duration-200 cursor-pointer shadow-md ${
              screenSharingEnabled
                ? 'bg-indigo-600 text-white border border-indigo-400/50'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white border border-zinc-700'
            }`}
            title={screenSharingEnabled ? 'Parar Partilha' : 'Partilhar Ecrã'}
          >
            <Monitor className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Right: Leave/End Call button */}
      <div className="flex items-center gap-2">
        <button
          onClick={onLeaveCall}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-lg hover:shadow-red-600/30 transition-all cursor-pointer active:scale-95"
        >
          <PhoneOff className="w-4 h-4 fill-current" />
          <span>{isOwner ? 'Encerrar Consulta' : 'Sair'}</span>
        </button>
      </div>
    </div>
  );
}
