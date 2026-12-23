"use client";

import { useState, useEffect } from "react";
import { ArrowRight, Heart, Calendar, Clock, Video, MapPin, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface ServiceAreaOption {
  id: string;
  name: string;
  priceKz: number | null;
  duration: string | null;
}

export default function ContactForm() {
  const [data, setData] = useState({
    nome: "",
    email: "",
    telefone: "",
    servicoId: "",
    servicoNome: "",
    modalidade: "ONLINE",
    dataConsulta: "",
    horaConsulta: "",
    mensagem: "",
  });

  const [services, setServices] = useState<ServiceAreaOption[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch active service areas from database
  useEffect(() => {
    async function loadServices() {
      try {
        setLoadingServices(true);
        const res = await fetch("/api/services");
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setServices(json.data);
        }
      } catch {
        // Fallback options will remain available
      } finally {
        setLoadingServices(false);
      }
    }
    loadServices();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!data.nome.trim()) {
      setErrorMsg("O nome completo é obrigatório.");
      return;
    }
    if (!data.telefone.trim()) {
      setErrorMsg("O número de telefone é obrigatório.");
      return;
    }
    if (!data.mensagem.trim()) {
      setErrorMsg("A mensagem / motivo da consulta é obrigatória.");
      return;
    }

    setSubmitting(true);

    try {
      const selectedArea = services.find((s) => s.id === data.servicoId);

      const res = await fetch("/api/agendamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: data.nome.trim(),
          email: data.email.trim() || undefined,
          telefone: data.telefone.trim(),
          serviceAreaId: data.servicoId || undefined,
          servico: selectedArea ? selectedArea.name : data.servicoNome || undefined,
          modalidade: data.modalidade,
          dataConsulta: data.dataConsulta || undefined,
          horaConsulta: data.horaConsulta || undefined,
          mensagem: data.mensagem.trim(),
        }),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Não foi possível registar o pedido de agendamento.");
      }

      setSent(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar pedido.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-8 md:p-12 border border-[var(--border)] bg-[var(--background)] space-y-4 shadow-sm animate-fadeIn">
        <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 flex items-center justify-center rounded-full mb-2">
          <CheckCircle2 size={28} />
        </div>
        <h3 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--primary)] font-bold">
          Pedido de Consulta Registado!
        </h3>
        <p className="text-sm text-[var(--foreground)] max-w-sm leading-relaxed">
          O seu agendamento foi submetido com o estado <b className="text-amber-600 uppercase text-xs">Solicitada</b>.
        </p>
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 text-xs text-[var(--muted-foreground)] space-y-1.5 w-full max-w-xs text-left">
          <p>👤 <b>Nome:</b> {data.nome}</p>
          <p>📱 <b>Telefone:</b> {data.telefone}</p>
          {data.email && <p>📧 <b>Email:</b> {data.email}</p>}
          <p>📅 <b>Data:</b> {data.dataConsulta ? data.dataConsulta : "A definir pelo psicólogo"}</p>
          {data.dataConsulta && data.horaConsulta && <p>⏰ <b>Horário:</b> {data.horaConsulta}</p>}
          <p>🌐 <b>Modalidade:</b> {data.modalidade === "ONLINE" ? "Online" : "Presencial"}</p>
        </div>
        <p className="text-xs text-[var(--muted-foreground)] max-w-xs pt-2">
          O Dr. José Malua analisará o seu pedido em breve e entrará em contacto para confirmação. Obrigado pela confiança!
        </p>
        <button
          onClick={() => {
            setSent(false);
            setData({
              nome: "",
              email: "",
              telefone: "",
              servicoId: "",
              servicoNome: "",
              modalidade: "ONLINE",
              dataConsulta: "",
              horaConsulta: "",
              mensagem: "",
            });
          }}
          className="mt-4 text-xs font-semibold text-[var(--primary)] underline cursor-pointer hover:opacity-80"
        >
          Submeter outro pedido de agendamento
        </button>
      </div>
    );
  }

  const field =
    "w-full bg-[var(--input-bg)] border border-[var(--border)] px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--ring)] transition-all";

  return (
    <form onSubmit={handleSubmit} className="bg-[var(--background)] border border-[var(--border)] p-8 md:p-10 space-y-5">
      <div className="space-y-1">
        <h3 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--primary)] font-bold">
          Marcar Consulta Online ou Presencial
        </h3>
        <p className="text-xs text-[var(--muted-foreground)]">
          Preencha o formulário para solicitar o seu agendamento direto na plataforma.
        </p>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-3 p-3 text-xs bg-red-500/10 border border-red-500/20 text-red-700 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Full Name & Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
            Nome completo <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={data.nome}
            onChange={(e) => setData({ ...data, nome: e.target.value })}
            className={field}
            placeholder="ex: Ana Filipa Rodrigues"
          />
        </div>
        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
            Telefone / WhatsApp <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{7,15}"
            required
            value={data.telefone}
            onChange={(e) => setData({ ...data, telefone: e.target.value })}
            className={field}
            placeholder="244923000000 (apenas algarismos)"
          />
        </div>
      </div>

      {/* Email (Optional) */}
      <div>
        <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
          Email de contacto <span className="text-gray-400 font-normal">(Opcional)</span>
        </label>
        <input
          type="email"
          value={data.email}
          onChange={(e) => setData({ ...data, email: e.target.value })}
          className={field}
          placeholder="ex: paciente@exemplo.com"
        />
      </div>

      {/* Service & Modality */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
            Serviço de interesse
          </label>
          <select
            value={data.servicoId}
            onChange={(e) => {
              const selected = services.find((s) => s.id === e.target.value);
              setData({
                ...data,
                servicoId: e.target.value,
                servicoNome: selected ? selected.name : "",
              });
            }}
            className={`${field} appearance-none cursor-pointer`}
          >
            <option value="">Selecionar serviço...</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.duration ? `(${s.duration})` : ""}
              </option>
            ))}
            {services.length === 0 && !loadingServices && (
              <>
                <option value="Psicoterapia Individual">Psicoterapia Individual</option>
                <option value="Terapia de Casal">Terapia de Casal</option>
                <option value="Psicologia Infantil e Juvenil">Psicologia Infantil e Juvenil</option>
                <option value="Avaliação Psicológica">Avaliação Psicológica</option>
              </>
            )}
          </select>
        </div>

        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
            Modalidade
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setData({ ...data, modalidade: "ONLINE" })}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold border transition-all cursor-pointer ${
                data.modalidade === "ONLINE"
                  ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                  : "bg-[var(--input-bg)] border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/50"
              }`}
            >
              <Video size={13} /> Online
            </button>
            <button
              type="button"
              onClick={() => setData({ ...data, modalidade: "PRESENTIAL" })}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold border transition-all cursor-pointer ${
                data.modalidade === "PRESENTIAL"
                  ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                  : "bg-[var(--input-bg)] border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/50"
              }`}
            >
              <MapPin size={13} /> Presencial
            </button>
          </div>
        </div>
      </div>

      {/* Date & Time selection (Defaults to NULL / empty) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
            <Calendar size={12} className="inline mr-1 text-[var(--primary)]" />
            Data Preferencial <span className="text-gray-400 font-normal">(Opcional)</span>
          </label>
          <input
            type="date"
            value={data.dataConsulta}
            onChange={(e) => setData({ ...data, dataConsulta: e.target.value })}
            className={field}
          />
        </div>

        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
            <Clock size={12} className="inline mr-1 text-[var(--primary)]" />
            Horário Preferencial <span className="text-gray-400 font-normal">(Opcional)</span>
          </label>
          <select
            value={data.horaConsulta}
            onChange={(e) => setData({ ...data, horaConsulta: e.target.value })}
            className={`${field} appearance-none cursor-pointer`}
          >
            <option value="">A definir pelo psicólogo</option>
            {["08:00", "09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00"].map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Message (Mandatory) */}
      <div>
        <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5 font-medium">
          Mensagem / Motivo da Consulta <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={3}
          required
          value={data.mensagem}
          onChange={(e) => setData({ ...data, mensagem: e.target.value })}
          className={`${field} resize-none`}
          placeholder="Descreva a sua situação ou o motivo da consulta..."
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-[var(--primary)] text-[var(--primary-foreground)] py-3 text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shadow-md"
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            <span>A registar o seu pedido...</span>
          </>
        ) : (
          <>
            <span>Enviar Pedido de Consulta</span>
            <ArrowRight size={14} />
          </>
        )}
      </button>

      <p className="text-[11px] text-[var(--muted-foreground)] text-center leading-relaxed">
        Os seus dados são confidenciais e protegidos pelo sigilo profissional. Nunca são partilhados com terceiros.
      </p>
    </form>
  );
}
