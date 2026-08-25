'use client';

import React, { useState } from 'react';
import {
  Activity, TrendingUp, Plus, Trash2, Calendar, Brain,
  ClipboardList, CheckCircle2, AlertCircle, Loader2,
  ChevronDown, ChevronUp, Clock, Sparkles, X, Shield,
  Stethoscope, FileText, HeartPulse, MessageSquare, Smile, Frown, Meh
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

interface EvolutionItem {
  id: string;
  encounterId: string | null;
  encounterTitle: string | null;
  sessionId: string | null;
  sessionNumber: number | null;
  title: string;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
  summaryNote: string;
  mentalState: string | null;
  wellbeingLevel: number | null;
  evolutionDate: string;
  createdAt: string;
}

interface EncounterItem {
  id: string;
  title: string;
  status: string;
  presentedComplaint: string | null;
  clinicalAssessment: string | null;
  summary: string | null;
  openedAt: string;
  closedAt: string | null;
  totalEvolutions: number;
}

interface EvolutionRecordResponse {
  patient: { id: string; fullName: string };
  activeEncounter: EncounterItem | null;
  encounters: EncounterItem[];
  evolutions: EvolutionItem[];
  stats: {
    totalEvolutions: number;
    firstSessionDate: string | null;
    lastSessionDate: string | null;
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatFullDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const MENTAL_STATE_PRESETS = [
  'Eutímico / Estável',
  'Ansioso / Hipervigilante',
  'Deprimido / Exausto',
  'Emocionado / Catártico',
  'Ligeiramente Ansioso',
  'Receptivo / Resiliente',
  'Motivado / Confiante',
];

function getWellbeingMeta(level: number | null) {
  if (level === null || level === undefined) return null;
  if (level <= 3) {
    return {
      label: `${level}/10 — Sofrimento / Mal-Estar Acentuado`,
      badgeClass: 'bg-red-500/10 text-red-700 border-red-500/20',
      barClass: 'bg-red-500',
      icon: Frown,
    };
  }
  if (level <= 6) {
    return {
      label: `${level}/10 — Moderado / Em Evolução`,
      badgeClass: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
      barClass: 'bg-amber-500',
      icon: Meh,
    };
  }
  return {
    label: `${level}/10 — Bom / Excelente Bem-Estar`,
    badgeClass: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
    barClass: 'bg-emerald-500',
    icon: Smile,
  };
}

export default function ClinicalEvolutionTab({ patientId }: { patientId: string }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [summaryNote, setSummaryNote] = useState('');
  const [subjective, setSubjective] = useState('');
  const [objective, setObjective] = useState('');
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');
  const [mentalState, setMentalState] = useState('');
  const [wellbeingLevel, setWellbeingLevel] = useState<number>(5);
  const [evolutionDate, setEvolutionDate] = useState(new Date().toISOString().split('T')[0]);
  const [sessionNumber, setSessionNumber] = useState('');

  const { data: record, loading, error, refetch } = useFetch<EvolutionRecordResponse>(
    `/api/admin/pacientes/${patientId}/evolucao`
  );

  const { mutate: createEvolution, loading: saving } = useMutation<
    {
      title: string;
      summaryNote: string;
      subjective?: string;
      objective?: string;
      assessment?: string;
      plan?: string;
      mentalState?: string;
      wellbeingLevel?: number;
      evolutionDate?: string;
      sessionNumber?: number;
    },
    unknown
  >();

  const { mutate: deleteEvolution } = useMutation<undefined, unknown>();

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('O título da evolução é obrigatório.');
      return;
    }
    if (!summaryNote.trim()) {
      setFormError('O resumo da evolução é obrigatório.');
      return;
    }

    const res = await createEvolution(`/api/admin/pacientes/${patientId}/evolucao`, 'POST', {
      title,
      summaryNote,
      subjective: subjective || undefined,
      objective: objective || undefined,
      assessment: assessment || undefined,
      plan: plan || undefined,
      mentalState: mentalState || undefined,
      wellbeingLevel,
      evolutionDate: evolutionDate || undefined,
      sessionNumber: sessionNumber ? Number(sessionNumber) : undefined,
    });

    if (res) {
      // Reset form and refresh
      setTitle('');
      setSummaryNote('');
      setSubjective('');
      setObjective('');
      setAssessment('');
      setPlan('');
      setMentalState('');
      setWellbeingLevel(5);
      setShowAddForm(false);
      refetch();
    }
  };

  const handleDelete = async (evolutionId: string) => {
    if (!confirm('Tem a certeza que deseja eliminar este registo de evolução clínica?')) return;
    setDeletingId(evolutionId);

    const ok = await deleteEvolution(`/api/admin/pacientes/${patientId}/evolucao/${evolutionId}`, 'DELETE', undefined);
    setDeletingId(null);
    if (ok) {
      refetch();
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all';
  const labelClass = 'block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--muted-foreground)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
        <span className="text-sm">A carregar registos de evolução clínica do paciente...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{error}</span>
        <button onClick={refetch} className="ml-auto text-xs font-semibold underline cursor-pointer">
          Tentar novamente
        </button>
      </div>
    );
  }

  const evolutions = record?.evolutions || [];
  const activeEncounter = record?.activeEncounter;
  const stats = record?.stats;
  const latestWellbeing = evolutions.length > 0 ? evolutions[0].wellbeingLevel : null;
  const latestWellbeingMeta = getWellbeingMeta(latestWellbeing);

  return (
    <div className="space-y-6">
      {/* Active Encounter Banner */}
      {activeEncounter ? (
        <div className="bg-gradient-to-br from-[var(--card)] to-[var(--background)] border border-[var(--primary)]/30 rounded-2xl p-6 shadow-xs space-y-4 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                <Brain className="w-5 h-5 text-[var(--primary)]" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-[var(--primary)] uppercase tracking-wider">
                  Prontuário / Episódio Clínico Ativo
                </span>
                <h2 className="text-base font-serif font-bold text-[var(--foreground)]">
                  {activeEncounter.title}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                ● ABERTO desde {formatDate(activeEncounter.openedAt)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {activeEncounter.presentedComplaint && (
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-1">
                <span className="text-[10px] font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3 h-3" /> Queixa Principal
                </span>
                <p className="text-[var(--muted-foreground)] leading-relaxed">{activeEncounter.presentedComplaint}</p>
              </div>
            )}
            {activeEncounter.clinicalAssessment && (
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-1">
                <span className="text-[10px] font-bold text-[var(--primary)] uppercase tracking-wider flex items-center gap-1.5">
                  <Stethoscope className="w-3 h-3" /> Avaliação & Hipótese Diagnóstica
                </span>
                <p className="text-[var(--muted-foreground)] leading-relaxed">{activeEncounter.clinicalAssessment}</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-[var(--primary)] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">Processo Clínico Contínuo</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Acompanhamento terapêutico registado sessão a sessão desde a primeira consulta.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header Action & Stats */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2 text-[var(--foreground)] font-semibold">
            <TrendingUp className="w-4 h-4 text-[var(--primary)]" />
            <span>Total de Registos: <b>{stats?.totalEvolutions ?? 0}</b></span>
          </div>

          {latestWellbeingMeta && (
            <div className="flex items-center gap-2 border-l border-[var(--border)] pl-4">
              <span className="text-[var(--muted-foreground)]">Último Bem-Estar:</span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${latestWellbeingMeta.badgeClass}`}>
                {latestWellbeingMeta.label}
              </span>
            </div>
          )}

          {stats?.firstSessionDate && (
            <span className="text-[var(--muted-foreground)] hidden md:inline border-l border-[var(--border)] pl-4">
              Início em <b>{formatDate(stats.firstSessionDate)}</b>
            </span>
          )}
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition-all cursor-pointer shrink-0"
        >
          {showAddForm ? (
            <>
              <X className="w-4 h-4" /> <span>Cancelar</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" /> <span>Registar Nova Evolução</span>
            </>
          )}
        </button>
      </div>

      {/* Add New Evolution Form */}
      {showAddForm && (
        <form onSubmit={handleCreate} className="bg-[var(--card)] border-2 border-[var(--primary)]/40 rounded-2xl p-6 space-y-5 shadow-md animate-fadeIn">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--primary)]" />
              <h3 className="text-sm font-serif font-bold text-[var(--foreground)]">
                Nova Evolução Clínica (Sessão Terapêutica)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Form Header Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>
                Título da Evolução <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ex: Sessão #6 — Reavaliação de Esquemas e Reestruturação Cognitiva"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Data da Sessão / Evolução</label>
              <input
                type="date"
                value={evolutionDate}
                onChange={(e) => setEvolutionDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Wellbeing Scale (0 to 10) */}
          <div className="bg-[var(--background)] border border-[var(--border)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--foreground)] flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-[var(--primary)]" />
                Escala de Bem-Estar / Mal-Estar do Paciente (0 a 10)
              </label>
              {(() => {
                const meta = getWellbeingMeta(wellbeingLevel);
                return meta ? (
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                ) : null;
              })()}
            </div>

            <p className="text-[11px] text-[var(--muted-foreground)]">
              Quanto <b>maior</b> o número, <b>maior o bem-estar</b> do paciente (0 = Mal-estar extremo/sofrimento · 10 = Bem-estar pleno).
            </p>

            {/* Score Selector Buttons (0-10) */}
            <div className="grid grid-cols-11 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                const isSelected = wellbeingLevel === num;
                let bgClass = 'bg-[var(--card)] text-[var(--muted-foreground)] border-[var(--border)]';
                if (isSelected) {
                  if (num <= 3) bgClass = 'bg-red-600 text-white border-red-600 font-bold shadow-sm';
                  else if (num <= 6) bgClass = 'bg-amber-500 text-white border-amber-500 font-bold shadow-sm';
                  else bgClass = 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-sm';
                }
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setWellbeingLevel(num)}
                    className={`py-2 text-xs font-semibold rounded-lg border text-center transition-all cursor-pointer hover:border-[var(--primary)] ${bgClass}`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            {/* Slider visual fallback */}
            <input
              type="range"
              min="0"
              max="10"
              step="1"
              value={wellbeingLevel}
              onChange={(e) => setWellbeingLevel(Number(e.target.value))}
              className="w-full accent-[var(--primary)] cursor-pointer"
            />
          </div>

          {/* Mental State Presets */}
          <div className="space-y-1.5">
            <label className={labelClass}>Estado Mental / Humor Observado</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {MENTAL_STATE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMentalState(preset)}
                  className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                    mentalState === preset
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] font-semibold'
                      : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)]/50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={mentalState}
              onChange={(e) => setMentalState(e.target.value)}
              placeholder="ex: Eutímico, Ansioso, Deprimido, Hipervigilante..."
              className={inputClass}
            />
          </div>

          {/* Main Summary Note */}
          <div>
            <label className={labelClass}>
              Resumo da Evolução Clínica <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={summaryNote}
              onChange={(e) => setSummaryNote(e.target.value)}
              placeholder="Descreva o resumo geral da evolução, principais temas abordados e resposta terapêutica..."
              className={inputClass}
              required
            />
          </div>

          {/* SOAP Model Structured Fields */}
          <div className="space-y-4 pt-2 border-t border-[var(--border)]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)] flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5" /> Modelo SOAP (Registo Estruturado Opcional)
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>S — Subjetivo (Relato do Paciente)</label>
                <textarea
                  rows={2}
                  value={subjective}
                  onChange={(e) => setSubjective(e.target.value)}
                  placeholder="Queixas, sentimentos e relato trazidos pelo paciente..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>O — Objetivo (Observação & Exame Mental)</label>
                <textarea
                  rows={2}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Observação comportamental, afeto, linguagem e postura..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>A — Avaliação (Hipótese & Esquemas)</label>
                <textarea
                  rows={2}
                  value={assessment}
                  onChange={(e) => setAssessment(e.target.value)}
                  placeholder="Análise do psicólogo, esquemas ativados e evolução clínica..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>P — Plano (Plano Terapêutico & TPC)</label>
                <textarea
                  rows={2}
                  value={plan}
                  onChange={(e) => setPlan(e.target.value)}
                  placeholder="Intervenção na sessão, plano de ação e tarefas para casa..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-md hover:opacity-90 transition-all disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>A guardar evolução...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Gravar Evolução Clínica</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Timeline of Evolutions */}
      {evolutions.length === 0 ? (
        <div className="py-20 text-center space-y-3 bg-[var(--card)] border border-[var(--border)] rounded-2xl">
          <Activity className="w-12 h-12 text-[var(--muted-foreground)]/40 mx-auto" />
          <p className="text-sm font-medium text-[var(--muted-foreground)]">
            Nenhum registo de evolução clínica encontrado para este paciente.
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Registar Primeira Evolução
          </button>
        </div>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-[var(--border)]">
          {evolutions.map((ev) => {
            const isExpanded = !!expandedIds[ev.id];
            const hasSOAP = ev.subjective || ev.objective || ev.assessment || ev.plan;
            const wbMeta = getWellbeingMeta(ev.wellbeingLevel);

            return (
              <div key={ev.id} className="relative group">
                {/* Timeline Step Marker */}
                <div className="absolute -left-[31px] top-1.5 w-6 h-6 rounded-full bg-[var(--card)] border-2 border-[var(--primary)] flex items-center justify-center shadow-xs">
                  <div className="w-2 h-2 rounded-full bg-[var(--primary)]" />
                </div>

                {/* Card Container */}
                <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs hover:border-[var(--primary)]/40 transition-all space-y-4">
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {ev.sessionNumber && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--primary)]/10 text-[var(--primary)] uppercase">
                            Sessão #{ev.sessionNumber}
                          </span>
                        )}
                        <span className="text-xs text-[var(--muted-foreground)] font-medium flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[var(--primary)]" />
                          {formatFullDate(ev.evolutionDate)}
                        </span>
                      </div>
                      <h4 className="text-sm font-serif font-bold text-[var(--foreground)]">{ev.title}</h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {wbMeta && (
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${wbMeta.badgeClass}`}>
                          Bem-Estar: {wbMeta.label}
                        </span>
                      )}
                      {ev.mentalState && (
                        <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-700 border border-purple-500/20">
                          {ev.mentalState}
                        </span>
                      )}
                      <button
                        onClick={() => handleDelete(ev.id)}
                        disabled={deletingId === ev.id}
                        className="p-1.5 text-[var(--muted-foreground)] hover:text-red-600 transition-colors cursor-pointer rounded-lg hover:bg-red-500/10"
                        title="Eliminar este registo"
                      >
                        {deletingId === ev.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Wellbeing Visual Meter */}
                  {ev.wellbeingLevel !== null && ev.wellbeingLevel !== undefined && (
                    <div className="space-y-1 bg-[var(--background)] border border-[var(--border)] rounded-xl p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--muted-foreground)] flex items-center gap-1.5">
                          <HeartPulse className="w-3.5 h-3.5 text-[var(--primary)]" /> Nível de Bem-Estar
                        </span>
                        <span className="font-bold text-[var(--foreground)]">{ev.wellbeingLevel} / 10</span>
                      </div>
                      <div className="w-full bg-[var(--border)] rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${wbMeta?.barClass || 'bg-[var(--primary)]'}`}
                          style={{ width: `${(ev.wellbeingLevel / 10) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Summary Note */}
                  <div className="text-xs text-[var(--foreground)] bg-[var(--background)] border border-[var(--border)] rounded-xl p-3.5 leading-relaxed">
                    <p className="font-semibold text-[10px] uppercase text-[var(--muted-foreground)] mb-1">
                      Resumo Terapêutico
                    </p>
                    {ev.summaryNote}
                  </div>

                  {/* SOAP Expandable Section */}
                  {hasSOAP && (
                    <div className="pt-2 border-t border-[var(--border)]">
                      <button
                        type="button"
                        onClick={() => toggleExpand(ev.id)}
                        className="flex items-center gap-2 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" /> <span>Ocultar Detalhes SOAP</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" /> <span>Ver Detalhes SOAP (Subjetivo, Objetivo, Avaliação, Plano)</span>
                          </>
                        )}
                      </button>

                      {isExpanded && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 animate-fadeIn">
                          {ev.subjective && (
                            <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 text-xs space-y-1">
                              <span className="text-[10px] font-bold text-amber-700 uppercase">S — Subjetivo (Relato)</span>
                              <p className="text-[var(--muted-foreground)] leading-relaxed">{ev.subjective}</p>
                            </div>
                          )}

                          {ev.objective && (
                            <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 text-xs space-y-1">
                              <span className="text-[10px] font-bold text-blue-700 uppercase">O — Objetivo (Observação)</span>
                              <p className="text-[var(--muted-foreground)] leading-relaxed">{ev.objective}</p>
                            </div>
                          )}

                          {ev.assessment && (
                            <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 text-xs space-y-1">
                              <span className="text-[10px] font-bold text-purple-700 uppercase">A — Avaliação Psicopedagógica</span>
                              <p className="text-[var(--muted-foreground)] leading-relaxed">{ev.assessment}</p>
                            </div>
                          )}

                          {ev.plan && (
                            <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 text-xs space-y-1">
                              <span className="text-[10px] font-bold text-emerald-700 uppercase">P — Plano Terapêutico & TPC</span>
                              <p className="text-[var(--muted-foreground)] leading-relaxed">{ev.plan}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
