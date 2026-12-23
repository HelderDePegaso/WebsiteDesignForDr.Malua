'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
  Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight,
  Video, MapPin, Plus, Loader2, WifiOff, CheckCircle2, X, Users, Sparkles,
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';
import { SessionStatus, SessionModality } from '@prisma/client';

// ── Types ────────────────────────────────────────────────────────────────

interface AgendaSlot {
  timeSlot: string;
  startAt: string;
  endAt: string;
  isAvailable: boolean;
  blockReason: string | null;
  session: {
    id: string;
    sessionNumber: number;
    patientName: string;
    patientEmail: string | null;
    modality: SessionModality;
    status: SessionStatus;
    isAnonymous: boolean;
    serviceAreaName: string | null;
  } | null;
}

interface AgendaData {
  date: string;
  slots: AgendaSlot[];
  totalBooked: number;
  totalAvailable: number;
}

interface BookingSuccessDetails {
  id: string;
  sessionNumber: number;
  patientName: string;
  patientEmail: string | null;
  modality: SessionModality;
  status: SessionStatus;
  serviceAreaName: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────

const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  REQUESTED: 'Solicitada', CONFIRMED: 'Confirmada', IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída', CANCELLED: 'Cancelada', NO_SHOW: 'Ausente', RESCHEDULED: 'Reagendada',
};

const SESSION_STATUS_COLORS: Record<SessionStatus, string> = {
  REQUESTED: 'bg-amber-500/10 text-amber-700',
  CONFIRMED: 'bg-emerald-500/10 text-emerald-700',
  IN_PROGRESS: 'bg-blue-500/10 text-blue-700',
  COMPLETED: 'bg-indigo-500/10 text-indigo-700',
  CANCELLED: 'bg-red-500/10 text-red-700',
  NO_SHOW: 'bg-purple-500/10 text-purple-700',
  RESCHEDULED: 'bg-orange-500/10 text-orange-700',
};

function formatDateDisplay(iso: string) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

// ── Main Component ───────────────────────────────────────────────────────

export default function AgendaPage() {
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [modality, setModality] = useState<SessionModality | 'ALL'>('ALL');
  const [showBookingModal, setShowBookingModal] = useState<AgendaSlot | boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const params = new URLSearchParams({ date: selectedDate, modality: modality || 'ALL' });
  const { data: agenda, loading, error, refetch } = useFetch<AgendaData>(`/api/admin/agenda?${params.toString()}`);
  const [localAgenda, setLocalAgenda] = useState<AgendaData | null>(null);

  const isToday = selectedDate === todayStr();

  useEffect(() => {
    if (agenda) {
      setLocalAgenda(agenda);
    }
  }, [agenda]);

  const handleBookingSuccess = (newBooking: BookingSuccessDetails) => {
    setShowBookingModal(false);
    setSuccessMsg('Consulta agendada com sucesso!');

    if (!newBooking) return;
    const bookingDate = newBooking.scheduledStartAt.split('T')[0];

    // Check if the filters currently applied match the new booking
    if (bookingDate === selectedDate && (modality === 'ALL' || modality === newBooking.modality)) {
      // Optimistic / Local update without refetching the whole list from DB via ajax
      if (localAgenda) {
        const bookingHour = new Date(newBooking.scheduledStartAt).getHours();
        const updatedSlots = localAgenda.slots.map((slot) => {
          const slotHour = new Date(slot.startAt).getHours();
          if (slotHour === bookingHour) {
            return {
              ...slot,
              isAvailable: false,
              session: {
                id: newBooking.id,
                sessionNumber: newBooking.sessionNumber,
                patientName: newBooking.patientName,
                patientEmail: newBooking.patientEmail,
                modality: newBooking.modality,
                status: newBooking.status,
                isAnonymous: false,
                serviceAreaName: newBooking.serviceAreaName,
              },
            };
          }
          return slot;
        });

        setLocalAgenda({
          ...localAgenda,
          slots: updatedSlots,
          totalBooked: updatedSlots.filter((s) => s.session).length,
          totalAvailable: updatedSlots.filter((s) => s.isAvailable).length,
        });
      }
    } else {
      // If they don't match, adjust filters to trigger natural fetch for that correct date/modality
      if (bookingDate !== selectedDate) {
        setSelectedDate(bookingDate);
      }
      if (modality !== 'ALL' && modality !== newBooking.modality) {
        setModality('ALL');
      }
    }

    setTimeout(() => setSuccessMsg(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Booking Modal */}
      {showBookingModal && (
        <BookingModal
          slot={typeof showBookingModal === 'object' ? showBookingModal : null}
          initialDate={selectedDate}
          onClose={() => setShowBookingModal(false)}
          onSuccess={handleBookingSuccess}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[var(--primary)]" />
            <span>Agenda &amp; Calendário Clínico</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Gestão unificada das consultas presenciais e online do Dr. José Malua.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Modality Filter */}
          <div className="flex items-center bg-[var(--secondary)]/50 p-1 rounded-xl border border-[var(--border)] text-xs font-medium">
            {(['ALL', 'ONLINE', 'PRESENTIAL'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setModality(m)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                  modality === m
                    ? 'bg-[var(--primary)] text-white shadow-xs font-semibold'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {m === 'ALL' ? 'Todos' : m === 'ONLINE' ? 'Online' : 'Presencial'}
              </button>
            ))}
          </div>

          {/* Novo Agendamento Button */}
          <button
            onClick={() => setShowBookingModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 shadow-md transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Agendamento</span>
          </button>
        </div>
      </div>

      {/* Success Toast Banner */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 rounded-xl text-xs font-semibold animate-fadeIn shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Date Navigator */}
      <div className="flex items-center justify-between bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
            className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold text-[var(--foreground)] font-serif px-2 capitalize">
            {formatDateDisplay(selectedDate)}
          </span>
          <button
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
            className="p-1.5 rounded-lg hover:bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          {!isToday && (
            <button
              onClick={() => setSelectedDate(todayStr())}
              className="ml-2 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
            >
              Hoje
            </button>
          )}
        </div>

        {localAgenda && (
          <div className="flex items-center gap-4 text-xs text-[var(--muted-foreground)]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <b className="text-[var(--foreground)]">{localAgenda.totalBooked}</b> agendadas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--border)]" />
              <b className="text-[var(--foreground)]">{localAgenda.totalAvailable}</b> livres
            </span>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
          <WifiOff className="w-5 h-5 shrink-0" />
          <div><p className="font-semibold">Erro ao carregar agenda</p><p className="text-xs opacity-80">{error}</p></div>
          <button onClick={refetch} className="ml-auto text-xs font-semibold underline cursor-pointer">Tentar novamente</button>
        </div>
      )}

      {/* Timeline */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-serif font-bold text-[var(--muted-foreground)] uppercase tracking-wider">
            Horários — {isToday ? 'Hoje' : formatDateDisplay(selectedDate)}
          </h2>
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[var(--muted-foreground)]" />}
        </div>

        {loading && !localAgenda ? (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-[var(--border)] animate-pulse" />
            ))}
          </div>
        ) : localAgenda?.slots.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <CalendarIcon className="w-12 h-12 text-[var(--muted-foreground)]/40 mx-auto" />
            <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem horários disponíveis para este dia</p>
            <button
              onClick={() => setShowBookingModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Registar Agendamento Manual</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {localAgenda?.slots.map((slot, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                  slot.session
                    ? 'bg-[var(--background)] border-[var(--border)] shadow-xs hover:border-[var(--primary)]/40'
                    : slot.isAvailable
                    ? 'bg-emerald-500/5 border-emerald-500/20 opacity-80 hover:opacity-100'
                    : 'bg-[var(--secondary)]/20 border-[var(--border)] opacity-50'
                }`}
              >
                {/* Time */}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--primary)] px-3 py-1 bg-[var(--primary)]/10 rounded-lg shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{slot.timeSlot}</span>
                  </div>

                  <div>
                    {slot.session ? (
                      <>
                        <h3 className="text-sm font-semibold text-[var(--foreground)]">{slot.session.patientName} {slot.session.isAnonymous && <span className="ml-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold text-violet-700">Anónimo</span>}</h3>
                        <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mt-0.5">
                          {slot.session.modality === 'ONLINE'
                            ? <><Video className="w-3.5 h-3.5 text-indigo-600" /> Videoconsulta</>
                            : <><MapPin className="w-3.5 h-3.5 text-emerald-600" /> Presencial</>}
                          {slot.session.serviceAreaName && <span className="opacity-60">· {slot.session.serviceAreaName}</span>}
                        </div>
                      </>
                    ) : slot.isAvailable ? (
                      <h3 className="text-sm font-medium text-emerald-700">Vaga livre</h3>
                    ) : (
                      <h3 className="text-sm font-medium text-[var(--muted-foreground)]">{slot.blockReason || 'Indisponível'}</h3>
                    )}
                  </div>
                </div>

                {/* Right Side */}
                <div className="shrink-0">
                  {slot.session ? (
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${SESSION_STATUS_COLORS[slot.session.status]}`}>
                      {SESSION_STATUS_LABELS[slot.session.status]}
                    </span>
                  ) : slot.isAvailable ? (
                    <button
                      onClick={() => setShowBookingModal(slot)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agendar
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Booking Modal ─────────────────────────────────────────────────────────

interface BookingModalProps {
  slot?: AgendaSlot | null;
  initialDate: string;
  onClose: () => void;
  onSuccess: (details: BookingSuccessDetails) => void;
}

interface ServiceAreaOption {
  id: string;
  name: string;
  priceKz: number | null;
}

function BookingModal({ slot, initialDate, onClose, onSuccess }: BookingModalProps) {
  const [patientId, setPatientId] = useState('');
  const [serviceAreaId, setServiceAreaId] = useState('');
  const [modality, setModality] = useState<SessionModality>('PRESENTIAL');

  const [bookingDate, setBookingDate] = useState(initialDate);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');

  const { data: patientsData } = useFetch<{ items: Array<{ id: string; fullName: string; patientCode: string | null }> }>('/api/admin/pacientes?limit=100');
  const { data: servicesData } = useFetch<ServiceAreaOption[]>('/api/admin/servicos');
  const { mutate, loading, error } = useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;

    let scheduledStartAt = slot?.startAt;
    let scheduledEndAt = slot?.endAt;
    let targetDate = initialDate;

    if (!slot) {
      targetDate = bookingDate;
      scheduledStartAt = new Date(`${bookingDate}T${startTime}:00`).toISOString();
      scheduledEndAt = new Date(`${bookingDate}T${endTime}:00`).toISOString();
    } else {
      targetDate = slot.startAt.split('T')[0];
    }

    const result = await mutate('/api/admin/agenda', 'POST', {
      patientUserId: patientId,
      serviceAreaId: serviceAreaId || undefined,
      modality,
      scheduledStartAt,
      scheduledEndAt,
    });

    if (result) {
      onSuccess(result as BookingSuccessDetails);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
          <h2 className="text-base font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Plus className="w-5 h-5 text-[var(--primary)]" />
            Novo Agendamento Clínico
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--secondary)] transition-colors cursor-pointer">
            <X className="w-5 h-5 text-[var(--muted-foreground)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Time Slot Info or Date/Time Picker */}
          {!slot ? (
            <div className="space-y-3 p-3.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] block mb-1">
                  Data da Consulta <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] block mb-1">
                    Hora Início <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] block mb-1">
                    Hora Fim <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 font-mono"
                    required
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[var(--primary)]/10 border border-[var(--primary)]/20 text-xs font-semibold text-[var(--primary)] flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {slot.timeSlot} · {new Date(slot.startAt).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}
            </div>
          )}

          {/* Patient Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--muted-foreground)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Paciente <span className="text-red-500">*</span>
            </label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            >
              <option value="">Selecionar paciente...</option>
              {patientsData?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} {p.patientCode ? `(${p.patientCode})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Service Area Select (Optional) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--muted-foreground)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--primary)]" />
                Serviço / Área de Atendimento
              </label>
              <span className="text-[10px] text-[var(--muted-foreground)] opacity-70">(Opcional)</span>
            </div>
            <select
              value={serviceAreaId}
              onChange={(e) => setServiceAreaId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
            >
              <option value="">Nenhuma área específica / A definir</option>
              {servicesData?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.priceKz !== null ? `(${new Intl.NumberFormat('pt-PT').format(s.priceKz)} Kz)` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Modality Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--muted-foreground)]">Modalidade</label>
            <div className="flex items-center gap-2">
              {[
                { val: 'PRESENTIAL' as SessionModality, label: 'Presencial', icon: MapPin },
                { val: 'ONLINE' as SessionModality, label: 'Online', icon: Video },
              ].map(({ val, label, icon: Icon }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setModality(val)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    modality === val
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                      : 'border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-medium text-[var(--muted-foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !patientId}
              className="flex-1 py-2.5 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Confirmar Agendamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
