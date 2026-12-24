'use client';

import React, { useState, useCallback } from 'react';
import {
  Users, Search, Phone, Mail, FileText, Calendar, Plus,
  ChevronRight, Loader2, WifiOff, Filter, X, ChevronLeft,
  AlertCircle, Shield, Stethoscope, Clock, CheckCircle2,
  User, Lock, MapPin, HeartPulse, Eye, EyeOff, Copy, ArrowLeft,
} from 'lucide-react';
import { useFetch, useMutation } from '@/hooks/useFetch';
import { SessionStatus, SessionModality, UserStatus } from '@prisma/client';
import ClinicalEvolutionTab from './ClinicalEvolutionTab';
import TreatmentPlanTab from './TreatmentPlanTab';

// ── Types ─────────────────────────────────────────────────────────────────

interface PatientItem {
  id: string;
  clinicalUserId: string;
  patientCode: string;
  isAnonymous: boolean;
  fullName: string;
  email: string | null;
  phone: string | null;
  status: UserStatus;
  onboardingStatus: string | null;
  totalSessions: number;
  lastSessionDate: string | null;
  lastSessionStatus: SessionStatus | null;
  createdAt: string;
}

interface PatientDetail {
  id: string;
  clinicalUserId: string;
  patientCode: string | null;
  isAnonymous: boolean;
  fullName: string;
  email: string | null;
  phone: string | null;
  status: UserStatus;
  birthDate: string | null;
  gender: string | null;
  address: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  onboardingStatus: string | null;
  createdAt: string;
  sessions: Array<{
    id: string;
    sessionNumber: number;
    encounterSessionNumber: number | null;
    scheduledStartAt: string;
    scheduledEndAt: string;
    modality: SessionModality;
    status: SessionStatus;
    serviceAreaName: string | null;
    notes: Array<{ id: string; content: string; createdAt: string }>;
    documents: Array<{ id: string; fileName: string; mimeType: string; sizeBytes: number; createdAt: string }>;
  }>;
  documents: Array<{ id: string; fileName: string; mimeType: string; sizeBytes: number; createdAt: string }>;
}

interface PatientsResponse {
  items: PatientItem[];
  pagination: { totalItems: number; totalPages: number; currentPage: number; limit: number };
}

interface CreatePatientForm {
  fullName: string;
  createAccount: boolean;
  email: string;
  phone: string;
  password: string;
  birthDate: string;
  gender: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  onboardingStatus: string;
}

interface CreatedPatientResult {
  id: string;
  patientCode: string;
  fullName: string;
  email: string | null;
  status: UserStatus;
  temporaryPassword?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Ativo',
  INACTIVE: 'Inativo',
  BLOCKED: 'Bloqueado',
};

const STATUS_COLORS: Record<UserStatus, string> = {
  ACTIVE: 'bg-emerald-500/10 text-emerald-700',
  INACTIVE: 'bg-gray-500/10 text-gray-600',
  BLOCKED: 'bg-red-500/10 text-red-700',
};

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

const GENDER_LABELS: Record<string, string> = {
  MALE: 'Masculino',
  FEMALE: 'Feminino',
  OTHER: 'Outro',
  PREFER_NOT_TO_SAY: 'Prefiro não dizer',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// ── Patient Detail Full Page ─────────────────────────────────────────────

function PatientDetailPage({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { data: patient, loading, error, refetch } = useFetch<PatientDetail>(`/api/admin/pacientes/${patientId}`);
  const [activeTab, setActiveTab] = useState<'info' | 'sessions' | 'evolution' | 'treatment' | 'documents'>('info');
  const [conversionName, setConversionName] = useState('');
  const [conversionEmail, setConversionEmail] = useState('');
  const [conversionPhone, setConversionPhone] = useState('');
  const [conversionError, setConversionError] = useState<string | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);

  async function convertPatient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConverting(true);
    setConversionError(null);
    try {
      const response = await fetch(`/api/admin/pacientes/${patientId}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: conversionName, email: conversionEmail, phone: conversionPhone }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Não foi possível converter o paciente.');
      setTemporaryPassword(result.data.temporaryPassword);
      await refetch();
    } catch (conversionError) {
      setConversionError(conversionError instanceof Error ? conversionError.message : 'Erro ao converter o paciente.');
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-[var(--background)] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--card)] shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Pacientes</span>
          </button>

          <span className="text-[var(--border)]">/</span>

          {loading ? (
            <div className="h-4 w-40 bg-[var(--border)] rounded animate-pulse" />
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-serif font-bold text-[var(--foreground)]">
                {patient?.fullName || 'Ficha do Paciente'}
              </h1>
              {patient?.patientCode && (
                <span className="text-[10px] font-mono text-[var(--muted-foreground)] uppercase bg-[var(--secondary)] px-2 py-0.5 rounded">
                  {patient.patientCode}
                </span>
              )}
              {patient?.status && (
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[patient.status]}`}>
                  {STATUS_LABELS[patient.status]}
                </span>
              )}
              {patient?.isAnonymous && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-700">Anónimo</span>}
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          className="p-2 rounded-xl hover:bg-[var(--secondary)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5 text-[var(--muted-foreground)]" />
        </button>
      </div>

      {/* Tabs */}
      <div className="shrink-0 flex items-center border-b border-[var(--border)] bg-[var(--card)] px-6 overflow-x-auto">
        {(['info', 'sessions', 'evolution', 'treatment', 'documents'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-3.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            {tab === 'info'
              ? 'Informações'
              : tab === 'sessions'
              ? `Sessões (${patient?.sessions.length ?? '–'})`
              : tab === 'evolution'
              ? '🩺 Evolução Clínica'
              : tab === 'treatment'
              ? '💊 Tratamento'
              : `Documentos (${patient?.documents.length ?? '–'})`}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

          {loading && (
            <div className="flex items-center justify-center py-32 gap-3 text-[var(--muted-foreground)]">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-sm">A carregar ficha clínica...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {patient && !loading && (
            <>
              {/* Info Tab */}
              {activeTab === 'info' && (
                <div className="space-y-6">
                  {/* Summary Banner */}
                  <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5 shadow-xs">
                    <div className="w-14 h-14 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                      <User className="w-7 h-7 text-[var(--primary)]" />
                    </div>
                    <div className="flex-1 space-y-0.5">
                      <h2 className="text-xl font-serif font-bold text-[var(--foreground)]">{patient.fullName}</h2>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Membro desde {formatDate(patient.createdAt)}
                        {patient.onboardingStatus && <> · Onboarding: <span className="font-semibold">{patient.onboardingStatus}</span></>}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${patient.status ? STATUS_COLORS[patient.status] : 'bg-amber-500/10 text-amber-700'}`}>
                        {STATUS_LABELS[patient.status]}
                      </span>
                      {patient.isAnonymous && <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-violet-500/10 text-violet-700">Paciente anónimo</span>}
                    </div>
                  </div>

                  {temporaryPassword && !patient.isAnonymous && (
                    <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
                      Conta real ativada. Palavra-passe temporária (mostrada uma vez): <code className="font-bold">{temporaryPassword}</code>
                    </p>
                  )}

                  {patient.isAnonymous && (
                    <form onSubmit={convertPatient} className="rounded-2xl border border-violet-300 bg-violet-50/70 p-5 space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-violet-900">Transformar em paciente real</h3>
                        <p className="mt-1 text-xs text-violet-800">Os dados clínicos e as sessões ficam associados à mesma ficha.</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input required value={conversionName} onChange={(event) => setConversionName(event.target.value)} placeholder="Nome completo" className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm" />
                        <input required type="email" value={conversionEmail} onChange={(event) => setConversionEmail(event.target.value)} placeholder="E-mail real" className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm" />
                        <input type="tel" inputMode="numeric" pattern="[0-9]{7,15}" value={conversionPhone} onChange={(event) => setConversionPhone(event.target.value)} placeholder="Telefone real (apenas algarismos)" className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm" />
                      </div>
                      {conversionError && <p role="alert" className="text-xs text-red-700">{conversionError}</p>}
                      {temporaryPassword && <p className="rounded-lg bg-white p-3 text-xs text-violet-900">Conta ativada. Palavra-passe temporária: <code className="font-bold">{temporaryPassword}</code></p>}
                      <button disabled={converting} className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{converting ? 'A converter…' : 'Converter paciente'}</button>
                    </form>
                  )}

                  {/* Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      { icon: Mail, label: 'Email', value: patient.email || 'N/A' },
                      { icon: Phone, label: 'Telefone', value: patient.phone || 'N/A' },
                      { icon: Calendar, label: 'Data de Nascimento', value: patient.birthDate ? formatDate(patient.birthDate) : 'N/A' },
                      { icon: User, label: 'Género', value: patient.gender ? (GENDER_LABELS[patient.gender] || patient.gender) : 'N/A' },
                      { icon: Shield, label: 'Estado da Conta', value: STATUS_LABELS[patient.status] },
                      { icon: Stethoscope, label: 'Estado de Onboarding', value: patient.onboardingStatus || 'N/A' },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)] uppercase font-semibold tracking-wider">
                          <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
                          {label}
                        </div>
                        <p className="text-sm font-semibold text-[var(--foreground)] break-all">{value}</p>
                      </div>
                    ))}
                  </div>

                  {patient.address && (
                    <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)] uppercase font-semibold tracking-wider">
                        <MapPin className="w-3.5 h-3.5 text-[var(--primary)]" />
                        Morada
                      </div>
                      <p className="text-sm text-[var(--foreground)]">{patient.address}</p>
                    </div>
                  )}

                  {(patient.emergencyContactName || patient.emergencyContactPhone) && (
                    <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-[10px] text-red-600 uppercase font-semibold tracking-wider">
                        <HeartPulse className="w-3.5 h-3.5" />
                        Contacto de Emergência
                      </div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">{patient.emergencyContactName || 'N/A'}</p>
                      <p className="text-sm text-[var(--muted-foreground)]">{patient.emergencyContactPhone || 'N/A'}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Sessions Tab */}
              {activeTab === 'sessions' && (
                <div className="space-y-3">
                  {patient.sessions.length === 0 ? (
                    <div className="py-24 text-center space-y-3">
                      <FileText className="w-12 h-12 text-[var(--muted-foreground)]/40 mx-auto" />
                      <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem sessões registadas para este paciente</p>
                    </div>
                  ) : (
                    patient.sessions.map((s) => (
                      <div key={s.id} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-[var(--primary)]">{s.encounterSessionNumber ? `#${s.encounterSessionNumber}` : 'N/A'}</span>
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${SESSION_STATUS_COLORS[s.status]}`}>
                            {SESSION_STATUS_LABELS[s.status]}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs text-[var(--muted-foreground)]">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />{formatDate(s.scheduledStartAt)}</span>
                          {s.serviceAreaName && <span className="flex items-center gap-1.5"><Stethoscope className="w-3.5 h-3.5 text-[var(--primary)]" />{s.serviceAreaName}</span>}
                          <span className="flex items-center gap-1.5">{s.modality === 'ONLINE' ? '🌐 Online' : '🏢 Presencial'}</span>
                        </div>
                        {s.notes.length > 0 && (
                          <p className="text-xs text-[var(--muted-foreground)] italic bg-[var(--background)] border border-[var(--border)] p-3 rounded-lg line-clamp-3">
                            {s.notes[0].content}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Evolution Tab */}
              {activeTab === 'evolution' && (
                patient.clinicalUserId
                  ? <ClinicalEvolutionTab patientId={patient.clinicalUserId} />
                  : <p className="p-6 text-sm text-[var(--muted-foreground)]">Associe uma conta para aceder às funcionalidades clínicas atualmente ligadas ao utilizador.</p>
              )}

              {/* Treatment Tab */}
              {activeTab === 'treatment' && (
                patient.clinicalUserId
                  ? <TreatmentPlanTab patientId={patient.clinicalUserId} />
                  : <p className="p-6 text-sm text-[var(--muted-foreground)]">Associe uma conta para aceder às funcionalidades clínicas atualmente ligadas ao utilizador.</p>
              )}

              {/* Documents Tab */}
              {activeTab === 'documents' && (
                <div className="space-y-3">
                  {patient.documents.length === 0 ? (
                    <div className="py-24 text-center space-y-3">
                      <FileText className="w-12 h-12 text-[var(--muted-foreground)]/40 mx-auto" />
                      <p className="text-sm font-medium text-[var(--muted-foreground)]">Nenhum documento carregado para este paciente</p>
                    </div>
                  ) : (
                    patient.documents.map((d) => (
                      <a
                        key={d.id}
                        href={`/api/documents/${d.id}/download`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-4 p-4 bg-[var(--card)] border border-[var(--border)] rounded-xl hover:border-[var(--primary)]/50 transition-all group shadow-xs"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-[var(--primary)]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[var(--foreground)] truncate">{d.fileName}</p>
                          <p className="text-xs text-[var(--muted-foreground)]">{formatBytes(d.sizeBytes)} · {formatDate(d.createdAt)}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors" />
                      </a>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Register Patient Full Page ────────────────────────────────────────────

function RegisterPatientPage({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [createdPatient, setCreatedPatient] = useState<CreatedPatientResult | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<CreatePatientForm>({
    fullName: '',
    createAccount: true,
    email: '',
    phone: '',
    password: '',
    birthDate: '',
    gender: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    onboardingStatus: 'PENDING',
  });

  const { mutate, loading } = useMutation<CreatePatientForm, CreatedPatientResult>();

  const handleChange = (field: keyof CreatePatientForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.fullName.trim()) { setFormError('O nome completo é obrigatório.'); return; }
    if (!form.phone.trim()) { setFormError('O telefone é obrigatório.'); return; }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setFormError('Formato de e-mail inválido.'); return; }

    const result = await mutate('/api/admin/pacientes', 'POST', {
      fullName: form.fullName,
      createAccount: form.createAccount,
      email: form.email,
      phone: form.phone || undefined,
      password: form.password || undefined,
      birthDate: form.birthDate || undefined,
      gender: form.gender || undefined,
      address: form.address || undefined,
      emergencyContactName: form.emergencyContactName || undefined,
      emergencyContactPhone: form.emergencyContactPhone || undefined,
      onboardingStatus: form.onboardingStatus || undefined,
    } as unknown as CreatePatientForm);

    if (result) {
      setCreatedPatient(result);
      setStep('success');
      onSuccess();
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40 focus:border-[var(--primary)] transition-all";
  const labelClass = "block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5";

  return (
    <div className="fixed inset-0 z-40 bg-[var(--background)] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--card)] shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Pacientes</span>
          </button>
          <span className="text-[var(--border)]">/</span>
          <h1 className="text-sm font-serif font-bold text-[var(--foreground)]">
            {step === 'success' ? 'Paciente Registado' : 'Registar Novo Paciente'}
          </h1>
        </div>

        <button
          onClick={onClose}
          className="p-2 rounded-xl hover:bg-[var(--secondary)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5 text-[var(--muted-foreground)]" />
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">

        {/* Step: Form */}
        {step === 'form' && (
          <form onSubmit={handleSubmit}>
            <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">

              {/* Page Header */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--primary)]/10 flex items-center justify-center shrink-0">
                  <Plus className="w-6 h-6 text-[var(--primary)]" />
                </div>
                <div>
                  <h2 className="text-xl font-serif font-bold text-[var(--foreground)]">Registar Novo Paciente</h2>
                  <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Crie a ficha clínica e a conta associada do paciente; o acesso ao portal pode ficar inativo.</p>
                </div>
              </div>

              {/* Error Banner */}
              {formError && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-sm">{formError}</span>
                </div>
              )}

              {/* Section 1: Dados Pessoais */}
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
                  <User className="w-4 h-4 text-[var(--primary)]" />
                  <span className="text-sm font-bold text-[var(--foreground)]">Dados Pessoais</span>
                </div>

                <div>
                  <label className={labelClass}>Nome Completo <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    placeholder="ex: Maria João Ferreira"
                    className={inputClass}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Data de Nascimento</label>
                    <input
                      type="date"
                      value={form.birthDate}
                      onChange={(e) => handleChange('birthDate', e.target.value)}
                      className={inputClass}
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Género</label>
                    <select
                      value={form.gender}
                      onChange={(e) => handleChange('gender', e.target.value)}
                      className={inputClass}
                    >
                      <option value="">— Selecionar —</option>
                      <option value="MALE">Masculino</option>
                      <option value="FEMALE">Feminino</option>
                      <option value="OTHER">Outro</option>
                      <option value="PREFER_NOT_TO_SAY">Prefiro não dizer</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Contactos */}
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
                  <Phone className="w-4 h-4 text-[var(--primary)]" />
                  <span className="text-sm font-bold text-[var(--foreground)]">Contactos</span>
                </div>

                <div>
                  <label className={labelClass}>E-mail</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="exemplo@email.com"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Telemóvel <span className="text-red-500">*</span></label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{7,15}"
                      value={form.phone}
                      onChange={(e) => handleChange('phone', e.target.value)}
                      placeholder="2449XXXXXXXX (apenas algarismos)"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Morada</label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                      placeholder="Rua, número, código postal, cidade"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Emergência */}
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
                  <HeartPulse className="w-4 h-4 text-red-500" />
                  <span className="text-sm font-bold text-[var(--foreground)]">Contacto de Emergência</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Nome</label>
                    <input
                      type="text"
                      value={form.emergencyContactName}
                      onChange={(e) => handleChange('emergencyContactName', e.target.value)}
                      placeholder="Nome do contacto"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Telemóvel</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{7,15}"
                      value={form.emergencyContactPhone}
                      onChange={(e) => handleChange('emergencyContactPhone', e.target.value)}
                      placeholder="2449XXXXXXXX (apenas algarismos)"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Acesso ao Portal */}
              <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
                  <Lock className="w-4 h-4 text-[var(--primary)]" />
                  <span className="text-sm font-bold text-[var(--foreground)]">Conta de Acesso</span>
                </div>

                <label className="flex items-start gap-3 text-sm text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={form.createAccount}
                    onChange={(e) => setForm((prev) => ({ ...prev, createAccount: e.target.checked }))}
                    className="mt-1 accent-[var(--primary)]"
                  />
                  <span>
                    Ativar acesso ao portal agora
                    <span className="block text-xs text-[var(--muted-foreground)] mt-1">
                      Mesmo desmarcado, será criada uma conta inativa associada à ficha. Pode ativar o acesso mais tarde.
                    </span>
                  </span>
                </label>

                {form.createAccount && <div>
                  <label className={labelClass}>Palavra-passe Inicial</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => handleChange('password', e.target.value)}
                      placeholder="Deixar em branco para gerar automaticamente"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-3 flex items-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)] mt-1.5">
                    Se deixar em branco, uma palavra-passe temporária será gerada e mostrada no passo seguinte.
                  </p>
                </div>}

                <div>
                  <label className={labelClass}>Estado de Onboarding</label>
                  <select
                    value={form.onboardingStatus}
                    onChange={(e) => handleChange('onboardingStatus', e.target.value)}
                    className={inputClass}
                  >
                    <option value="PENDING">Pendente (primeiro acesso)</option>
                    <option value="ACTIVE">Ativo (onboarding completo)</option>
                    <option value="INACTIVE">Inativo</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="sticky bottom-0 bg-[var(--card)] border-t border-[var(--border)] px-6 py-4 flex items-center justify-between gap-4 shadow-lg">
              <p className="text-xs text-[var(--muted-foreground)]">
                Campos com <span className="text-red-500 font-bold">*</span> são obrigatórios
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold shadow-md hover:opacity-90 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /><span>A registar...</span></>
                  ) : (
                    <><Plus className="w-4 h-4" /><span>Registar Paciente</span></>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Step: Success */}
        {step === 'success' && createdPatient && (
          <div className="max-w-lg mx-auto px-6 py-20 flex flex-col items-center text-center gap-8">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-bold text-[var(--foreground)]">Paciente Registado!</h2>
              <p className="text-sm text-[var(--muted-foreground)] mt-2">
                A ficha clínica foi criada com sucesso no sistema.
              </p>
            </div>

            {/* Patient Card */}
            <div className="w-full bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4 text-left shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[var(--muted-foreground)] uppercase">{createdPatient.patientCode}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${createdPatient.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'}`}>
                  {createdPatient.status === 'ACTIVE' ? 'Conta ativa' : 'Conta inativa'}
                </span>
              </div>
              <p className="font-serif font-bold text-xl text-[var(--foreground)]">{createdPatient.fullName}</p>
              {createdPatient.email && <p className="text-sm text-[var(--muted-foreground)] flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[var(--primary)]" /> {createdPatient.email}
              </p>}

              {/* Temporary password */}
              {createdPatient.temporaryPassword && (
                <div className="mt-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                  <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Lock className="w-3 h-3" /> Palavra-passe Temporária
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2">
                    <code className="text-sm font-mono font-bold text-[var(--foreground)] tracking-widest">
                      {createdPatient.temporaryPassword}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdPatient.temporaryPassword!)}
                      className="text-[var(--muted-foreground)] hover:text-[var(--primary)] transition-colors cursor-pointer"
                      title="Copiar"
                    >
                      {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-amber-700/80">Anote esta palavra-passe. Não será mostrada novamente.</p>
                </div>
              )}
            </div>

            <button
              onClick={onClose}
              className="px-8 py-3 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold shadow-md hover:opacity-90 transition-all cursor-pointer"
            >
              Concluir e Voltar à Lista
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────

export default function PacientesPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'BLOCKED'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [showRegisterPage, setShowRegisterPage] = useState(false);

  const params = new URLSearchParams({
    page: String(page),
    limit: '12',
    ...(search ? { search } : {}),
    ...(filterStatus !== 'ALL' ? { status: filterStatus } : {}),
  });

  const { data: result, loading, error, refetch } = useFetch<PatientsResponse>(`/api/admin/pacientes?${params.toString()}`);

  const patients = result?.items || [];
  const pagination = result?.pagination;

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  }, []);

  const handleFilterStatus = useCallback((s: typeof filterStatus) => {
    setFilterStatus(s);
    setPage(1);
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Full-page panels rendered on top of list */}
      {selectedPatientId && (
        <PatientDetailPage patientId={selectedPatientId} onClose={() => setSelectedPatientId(null)} />
      )}

      {showRegisterPage && (
        <RegisterPatientPage
          onClose={() => setShowRegisterPage(false)}
          onSuccess={() => { refetch(); }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-xs">
        <div>
          <h1 className="text-xl font-serif font-bold text-[var(--foreground)] flex items-center gap-2">
            <Users className="w-5 h-5 text-[var(--primary)]" />
            <span>Fichas e Registos de Pacientes</span>
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            Gestão dos dados clínicos, histórico e ficheiros de cada paciente do Dr. José Malua.
            {pagination && <span className="ml-2 font-semibold text-[var(--foreground)]">{pagination.totalItems} pacientes</span>}
          </p>
        </div>
        <button
          onClick={() => setShowRegisterPage(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[var(--primary)] text-white text-sm font-semibold rounded-xl shadow-md hover:opacity-90 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Registar Paciente
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--muted-foreground)]" />
          <input
            type="text"
            value={search}
            onChange={handleSearch}
            placeholder="Pesquisar por nome, e-mail ou telemóvel..."
            className="w-full pl-9 pr-3 py-2 bg-[var(--background)] border border-[var(--border)] rounded-xl text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/40"
          />
          {search && (
            <button onClick={() => { setSearch(''); setPage(1); }} className="absolute right-2.5 top-2.5 cursor-pointer">
              <X className="w-4 h-4 text-[var(--muted-foreground)] hover:text-[var(--foreground)]" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[var(--muted-foreground)]" />
          {(['ALL', 'ACTIVE', 'INACTIVE', 'BLOCKED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => handleFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                filterStatus === st
                  ? 'bg-[var(--primary)] text-white font-semibold shadow-xs'
                  : 'bg-[var(--background)] text-[var(--muted-foreground)] border border-[var(--border)] hover:text-[var(--foreground)]'
              }`}
            >
              {st === 'ALL' ? 'Todos' : STATUS_LABELS[st as UserStatus]}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
          <WifiOff className="w-5 h-5 shrink-0" />
          <div><p className="font-semibold">Erro ao carregar pacientes</p><p className="text-xs opacity-80">{error}</p></div>
          <button onClick={refetch} className="ml-auto text-xs font-semibold underline cursor-pointer">Tentar novamente</button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 h-48 animate-pulse" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && patients.length === 0 && (
        <div className="py-20 text-center">
          <Users className="w-12 h-12 text-[var(--muted-foreground)]/40 mx-auto mb-4" />
          <p className="text-base font-medium text-[var(--muted-foreground)]">
            {search ? `Sem resultados para "${search}"` : 'Nenhum paciente encontrado'}
          </p>
          {search ? (
            <button onClick={() => setSearch('')} className="mt-2 text-xs text-[var(--primary)] hover:underline cursor-pointer">
              Limpar pesquisa
            </button>
          ) : (
            <button
              onClick={() => setShowRegisterPage(true)}
              className="mt-4 flex items-center gap-2 px-4 py-2.5 bg-[var(--primary)] text-white text-sm font-semibold rounded-xl shadow-md hover:opacity-90 transition-all cursor-pointer mx-auto"
            >
              <Plus className="w-4 h-4" />
              Registar Primeiro Paciente
            </button>
          )}
        </div>
      )}

      {/* Patients Grid */}
      {!loading && !error && patients.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {patients.map((patient) => (
            <div
              key={patient.id}
              className={`bg-[var(--card)] border rounded-2xl p-5 shadow-xs hover:border-[var(--primary)]/50 transition-all flex flex-col justify-between space-y-4 group ${patient.isAnonymous ? 'border-violet-300 ring-1 ring-violet-200' : 'border-[var(--border)]'}`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-base font-serif font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors leading-tight">
                      {patient.fullName}
                    </h2>
                    <span className="text-[10px] font-mono text-[var(--muted-foreground)] uppercase">
                      {patient.patientCode || patient.id.slice(0, 8)}
                    </span>
                    {patient.isAnonymous && <span className="mt-1 inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-700">Paciente anónimo</span>}
                  </div>
                  <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${patient.status ? STATUS_COLORS[patient.status] : 'bg-amber-500/10 text-amber-700'}`}>
                    {STATUS_LABELS[patient.status]}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-[var(--muted-foreground)]">
                  {patient.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                      <span className="truncate">{patient.email}</span>
                    </div>
                  )}
                  {patient.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />
                      <span>{patient.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 text-[11px] text-[var(--muted-foreground)]">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <b>{patient.totalSessions}</b> sessões
                  </span>
                  {patient.lastSessionDate && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDate(patient.lastSessionDate)}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedPatientId(patient.id)}
                  className="p-1.5 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white transition-colors cursor-pointer"
                  title="Ver Ficha Clínica Completa"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-[var(--card)] border border-[var(--border)] rounded-xl p-4">
          <p className="text-xs text-[var(--muted-foreground)]">
            Página {pagination.currentPage} de {pagination.totalPages} · {pagination.totalItems} pacientes
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-[var(--foreground)] px-2">{page}</span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
