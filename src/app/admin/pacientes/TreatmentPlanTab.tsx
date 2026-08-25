'use client';

import React, { useState, useEffect } from 'react';
import {
  Brain, Target, Wrench, Clock, Pill, ShieldAlert,
  StickyNote, Save, CheckCircle2, AlertCircle, Loader2,
  Pencil, X, BookOpen, Sparkles, RefreshCw, Calendar,
  ChevronDown, ChevronUp,
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';

interface TreatmentPlanData {
  id: string;
  encounterId: string | null;
  approach: string | null;
  goals: string | null;
  procedures: string | null;
  frequency: string | null;
  estimatedDuration: string | null;
  medications: string | null;
  contraindications: string | null;
  notes: string | null;
  updatedAt: string;
  createdAt: string;
}

interface ActiveEncounter {
  id: string;
  title: string;
  status: string;
}

interface TreatmentPlanResponse {
  patient: { id: string; fullName: string };
  activeEncounter: ActiveEncounter | null;
  plan: TreatmentPlanData | null;
}

const FREQUENCY_OPTIONS = ['Semanal', 'Quinzenal', 'Mensal', '2x por semana', 'Conforme necessário'];
const APPROACH_PRESETS = [
  'Terapia Cognitivo-Comportamental (TCC)',
  'Terapia do Esquema',
  'EMDR',
  'Terapia Centrada na Pessoa',
  'Terapia de Aceitação e Compromisso (ACT)',
  'Terapia Psicodinâmica',
  'Mindfulness-Based Cognitive Therapy (MBCT)',
  'Terapia Familiar Sistémica',
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface SectionProps {
  icon: React.ElementType;
  label: string;
  color: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function PlanSection({ icon: Icon, label, color, children, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-[var(--background)] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
            <Icon className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold text-[var(--foreground)]">{label}</span>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[var(--muted-foreground)]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[var(--muted-foreground)]" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-[var(--border)] pt-4">
          {children}
        </div>
      )}
    </div>
  );
}

export default function TreatmentPlanTab({ patientId }: { patientId: string }) {
  const [editing, setEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form fields
  const [approach, setApproach] = useState('');
  const [goals, setGoals] = useState('');
  const [procedures, setProcedures] = useState('');
  const [frequency, setFrequency] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('');
  const [medications, setMedications] = useState('');
  const [contraindications, setContraindications] = useState('');
  const [notes, setNotes] = useState('');

  const { data: record, loading, error, refetch } = useFetch<TreatmentPlanResponse>(
    `/api/admin/pacientes/${patientId}/tratamento`
  );

  const { mutate: savePlan, loading: saving } = useMutation<Record<string, string | null | undefined>, unknown>();

  // Populate form when data loads
  useEffect(() => {
    if (record?.plan) {
      const p = record.plan;
      setApproach(p.approach ?? '');
      setGoals(p.goals ?? '');
      setProcedures(p.procedures ?? '');
      setFrequency(p.frequency ?? '');
      setEstimatedDuration(p.estimatedDuration ?? '');
      setMedications(p.medications ?? '');
      setContraindications(p.contraindications ?? '');
      setNotes(p.notes ?? '');
    }
  }, [record]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await savePlan(`/api/admin/pacientes/${patientId}/tratamento`, 'POST', {
      approach: approach || null,
      goals: goals || null,
      procedures: procedures || null,
      frequency: frequency || null,
      estimatedDuration: estimatedDuration || null,
      medications: medications || null,
      contraindications: contraindications || null,
      notes: notes || null,
      encounterId: record?.activeEncounter?.id ?? null,
    });

    if (res) {
      setSaveSuccess(true);
      setEditing(false);
      refetch();
      setTimeout(() => setSaveSuccess(false), 4000);
    }
  };

  const handleCancel = () => {
    if (record?.plan) {
      const p = record.plan;
      setApproach(p.approach ?? '');
      setGoals(p.goals ?? '');
      setProcedures(p.procedures ?? '');
      setFrequency(p.frequency ?? '');
      setEstimatedDuration(p.estimatedDuration ?? '');
      setMedications(p.medications ?? '');
      setContraindications(p.contraindications ?? '');
      setNotes(p.notes ?? '');
    }
    setEditing(false);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all resize-none';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-[var(--muted-foreground)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)]" />
        <span className="text-sm">A carregar plano de tratamento...</span>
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

  const plan = record?.plan;
  const encounter = record?.activeEncounter;
  const hasPlan = !!plan;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[var(--card)] to-[var(--background)] border border-[var(--primary)]/25 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6 text-[var(--primary)]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-serif font-bold text-[var(--foreground)]">
              Plano de Tratamento Terapêutico
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] max-w-lg">
              Documento clínico onde o psicólogo regista a abordagem terapêutica, objetivos, procedimentos e técnicas em uso no tratamento do paciente.
            </p>
            {encounter && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                  ● Episódio Ativo
                </span>
                <span className="text-[11px] text-[var(--muted-foreground)] font-medium">{encounter.title}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {saveSuccess && (
            <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 animate-fadeIn">
              <CheckCircle2 className="w-3.5 h-3.5" /> Guardado!
            </span>
          )}

          {editing ? (
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] border border-[var(--border)] rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancelar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white text-xs font-semibold rounded-xl shadow-xs hover:opacity-90 transition-all cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              {hasPlan ? 'Editar Plano' : 'Criar Plano de Tratamento'}
            </button>
          )}
        </div>
      </div>

      {/* Last updated info */}
      {plan?.updatedAt && !editing && (
        <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] px-1">
          <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
          <span>Última atualização: <span className="font-semibold text-[var(--foreground)]">{formatDate(plan.updatedAt)}</span></span>
        </div>
      )}

      {/* EDITING FORM */}
      {editing && (
        <form onSubmit={handleSave} className="space-y-4 animate-fadeIn">
          {/* Approach section */}
          <div className="bg-[var(--card)] border-2 border-[var(--primary)]/30 rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
              <Sparkles className="w-4 h-4 text-[var(--primary)]" />
              <h3 className="text-sm font-serif font-bold text-[var(--foreground)]">Editar Plano de Tratamento</h3>
            </div>

            {/* Approach */}
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <Brain className="w-3 h-3 inline mr-1 text-violet-600" />
                Abordagem / Modalidade Terapêutica
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {APPROACH_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setApproach(preset)}
                    className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      approach === preset
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)] font-semibold'
                        : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[var(--primary)]/50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={approach}
                onChange={(e) => setApproach(e.target.value)}
                placeholder="ex: Terapia Cognitivo-Comportamental associada à Terapia do Esquema..."
                className={inputClass}
              />
            </div>

            {/* Goals */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <Target className="w-3 h-3 inline mr-1 text-blue-600" />
                Objetivos Terapêuticos
              </label>
              <textarea
                rows={3}
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                placeholder="Descreva os objetivos gerais e específicos do tratamento..."
                className={inputClass}
              />
            </div>

            {/* Procedures */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <Wrench className="w-3 h-3 inline mr-1 text-amber-600" />
                Técnicas e Procedimentos em Uso
              </label>
              <textarea
                rows={3}
                value={procedures}
                onChange={(e) => setProcedures(e.target.value)}
                placeholder="Liste as técnicas terapêuticas específicas aplicadas nas sessões..."
                className={inputClass}
              />
            </div>

            {/* Frequency & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  <Clock className="w-3 h-3 inline mr-1 text-emerald-600" />
                  Frequência das Sessões
                </label>
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {FREQUENCY_OPTIONS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFrequency(f)}
                      className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                        frequency === f
                          ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                          : 'bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-emerald-500/50'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  placeholder="ex: Semanal"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  <RefreshCw className="w-3 h-3 inline mr-1 text-cyan-600" />
                  Duração Estimada do Tratamento
                </label>
                <input
                  type="text"
                  value={estimatedDuration}
                  onChange={(e) => setEstimatedDuration(e.target.value)}
                  placeholder="ex: 3 a 6 meses, Tempo indeterminado..."
                  className={`${inputClass} mt-1`}
                />
              </div>
            </div>

            {/* Medications */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <Pill className="w-3 h-3 inline mr-1 text-pink-600" />
                Medicação Associada (Referência Clínica)
              </label>
              <textarea
                rows={2}
                value={medications}
                onChange={(e) => setMedications(e.target.value)}
                placeholder="Medicação em uso prescrita por outro clínico, relevante para o acompanhamento..."
                className={inputClass}
              />
            </div>

            {/* Contraindications */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <ShieldAlert className="w-3 h-3 inline mr-1 text-red-600" />
                Contraindicações e Precauções Clínicas
              </label>
              <textarea
                rows={2}
                value={contraindications}
                onChange={(e) => setContraindications(e.target.value)}
                placeholder="Precauções, riscos específicos, abordagens a evitar..."
                className={inputClass}
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <StickyNote className="w-3 h-3 inline mr-1 text-slate-500" />
                Notas Adicionais do Clínico
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observações clínicas relevantes, considerações para o tratamento..."
                className={inputClass}
              />
            </div>

            {/* Save action */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-md hover:opacity-90 transition-all disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>A guardar...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar Plano de Tratamento</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* READ-ONLY VIEW */}
      {!editing && !hasPlan && (
        <div className="py-20 text-center space-y-4 bg-[var(--card)] border border-dashed border-[var(--border)] rounded-2xl">
          <BookOpen className="w-12 h-12 text-[var(--muted-foreground)]/30 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--foreground)]">Plano de Tratamento não definido</p>
            <p className="text-xs text-[var(--muted-foreground)] max-w-sm mx-auto">
              Registe os procedimentos, abordagem e objetivos terapêuticos para este paciente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Criar Plano de Tratamento
          </button>
        </div>
      )}

      {!editing && hasPlan && (
        <div className="space-y-4 animate-fadeIn">

          {/* Approach */}
          {plan.approach && (
            <PlanSection icon={Brain} label="Abordagem / Modalidade Terapêutica" color="bg-violet-500/10 text-violet-600">
              <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{plan.approach}</p>
            </PlanSection>
          )}

          {/* Goals */}
          {plan.goals && (
            <PlanSection icon={Target} label="Objetivos Terapêuticos" color="bg-blue-500/10 text-blue-600">
              <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{plan.goals}</p>
            </PlanSection>
          )}

          {/* Procedures */}
          {plan.procedures && (
            <PlanSection icon={Wrench} label="Técnicas e Procedimentos em Uso" color="bg-amber-500/10 text-amber-600">
              <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{plan.procedures}</p>
            </PlanSection>
          )}

          {/* Frequency & Duration */}
          {(plan.frequency || plan.estimatedDuration) && (
            <PlanSection icon={Clock} label="Frequência e Duração" color="bg-emerald-500/10 text-emerald-600">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {plan.frequency && (
                  <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-emerald-600" /> Frequência das Sessões
                    </span>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{plan.frequency}</p>
                  </div>
                )}
                {plan.estimatedDuration && (
                  <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider flex items-center gap-1.5">
                      <RefreshCw className="w-3 h-3 text-cyan-600" /> Duração Estimada
                    </span>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{plan.estimatedDuration}</p>
                  </div>
                )}
              </div>
            </PlanSection>
          )}

          {/* Medications */}
          {plan.medications && (
            <PlanSection icon={Pill} label="Medicação Associada (Referência Clínica)" color="bg-pink-500/10 text-pink-600">
              <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{plan.medications}</p>
            </PlanSection>
          )}

          {/* Contraindications */}
          {plan.contraindications && (
            <PlanSection icon={ShieldAlert} label="Contraindicações e Precauções Clínicas" color="bg-red-500/10 text-red-600">
              <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{plan.contraindications}</p>
            </PlanSection>
          )}

          {/* Notes */}
          {plan.notes && (
            <PlanSection icon={StickyNote} label="Notas Adicionais do Clínico" color="bg-slate-500/10 text-slate-600">
              <p className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{plan.notes}</p>
            </PlanSection>
          )}

          {/* Empty state if all fields are null */}
          {!plan.approach && !plan.goals && !plan.procedures && !plan.frequency &&
           !plan.estimatedDuration && !plan.medications && !plan.contraindications && !plan.notes && (
            <div className="py-12 text-center space-y-2 bg-[var(--card)] border border-[var(--border)] rounded-2xl">
              <p className="text-sm text-[var(--muted-foreground)]">O plano de tratamento ainda não tem conteúdo. Clique em "Editar Plano" para adicionar informação.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
