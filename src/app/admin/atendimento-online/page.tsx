'use client';

import React, { useState } from 'react';
import { Video, Mic, MicOff, Camera, CameraOff, Lock, Play, Users, Clock, ExternalLink, CheckCircle2 } from 'lucide-react';

export default function AtendimentoOnlinePage() {
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Video className="w-5 h-5 text-indigo-600" />
            <span>Consultório de Atendimento Online</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Sala virtual encriptada para consultas de psicologia à distância com o Dr. José Malua.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs font-medium">
          <Lock className="w-3.5 h-3.5" />
          <span>Ligação Encriptada Ponto-a-Ponto</span>
        </div>
      </div>

      {/* Main Grid: Virtual Room Preview & Online Sessions Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Virtual Room Controls Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-black/90 rounded-2xl p-6 text-white aspect-video relative flex flex-col justify-between overflow-hidden shadow-xl border border-white/10">
            
            {/* Top Bar inside room */}
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Sala Virtual #DR-MALUA-ROOM</span>
              </div>
              <span className="text-xs text-white/60 font-mono">HD 1080p</span>
            </div>

            {/* Middle Video Mock */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-gradient-to-b from-transparent via-emerald-950/20 to-black/80">
              <div className="w-20 h-20 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-serif text-2xl font-bold border-2 border-emerald-400 mb-3 shadow-lg">
                JM
              </div>
              <h3 className="text-lg font-serif font-bold text-white">Dr. José Malua</h3>
              <p className="text-xs text-emerald-200/80">Pronto para iniciar a videoconsulta</p>
            </div>

            {/* Bottom Controls Bar */}
            <div className="relative z-10 flex items-center justify-between bg-white/10 backdrop-blur-md p-3 rounded-xl border border-white/15">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMicOn(!micOn)}
                  className={`p-2.5 rounded-xl transition-all ${
                    micOn ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-red-500 text-white'
                  }`}
                  title={micOn ? 'Desativar Microfone' : 'Ativar Microfone'}
                >
                  {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>

                <button
                  onClick={() => setCameraOn(!cameraOn)}
                  className={`p-2.5 rounded-xl transition-all ${
                    cameraOn ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-red-500 text-white'
                  }`}
                  title={cameraOn ? 'Desativar Câmara' : 'Ativar Câmara'}
                >
                  {cameraOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
                </button>
              </div>

              <button className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer">
                <Play className="w-4 h-4 fill-current" />
                <span>Entrar na Consulta</span>
              </button>
            </div>

          </div>
        </div>

        {/* Right Column: Online Queue */}
        <div className="space-y-4">
          <h2 className="text-base font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>Fila de Espera Online Hoje</span>
          </h2>

          <div className="space-y-3">
            {[
              { patient: 'Pedro Miguel Santos', time: '11:30 (Agora)', status: 'Na Sala de Espera', isNow: true },
              { patient: 'João Carlos Ramos', time: '17:00', status: 'Agendada', isNow: false },
            ].map((item, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border space-y-2 transition-all ${
                  item.isNow
                    ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-950 dark:text-indigo-200'
                    : 'bg-[var(--card)] border-[var(--border)] text-[var(--foreground)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold font-serif">{item.patient}</span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    item.isNow ? 'bg-indigo-600 text-white animate-pulse' : 'bg-[var(--secondary)] text-[var(--muted-foreground)]'
                  }`}>
                    {item.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)] pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {item.time}
                  </span>
                  <button className="text-[11px] font-medium text-indigo-600 hover:underline flex items-center gap-1">
                    <span>Enviar Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-[var(--card)] border border-[var(--border)] text-xs text-[var(--muted-foreground)] space-y-2">
            <h4 className="font-semibold text-[var(--foreground)] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Instruções do Consultório Remoto</span>
            </h4>
            <p className="text-[11px] leading-relaxed">
              O link de acesso individual é enviado automaticamente por e-mail e SMS ao paciente 15 minutos antes do início da sessão.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
