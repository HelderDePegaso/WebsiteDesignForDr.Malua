'use client';

import React, { useState, useCallback } from 'react';
import {
  Users, Search, Phone, Mail, FileText, Calendar, Plus,
  ChevronRight, Loader2, WifiOff, Filter, X, ChevronLeft,
  AlertCircle, Shield, Stethoscope, Clock,
} from 'lucide-react';
import { useFetch } from '@/hooks/useFetch';
import { SessionStatus, SessionModality, UserStatus } from '@prisma/client';

// ── Types ─────────────────────────────────────────────────────────────────

interface PatientItem {
  id: string;
  patientCode: string | null;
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
  patientCode: string | null;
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

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// ── Patient Detail Modal ─────────────────────────────────────────────────

function PatientDetailModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const { data: patient, loading, error } = useFetch<PatientDetail>(`/api/admin/pacientes/${patientId}`);
  const [activeTab, setActiveTab] = useState<'info' | 'sessions' | 'documents'>('info');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-[var(--border)] shrink-0">
          <div>
            {loading ? (
              <div className="h-5 w-40 bg-[var(--border)] rounded animate-pulse" />
            ) : (
              <h2 className="text-base font-serif font-bold text-[var(--foreground)]">
                {patient?.fullName || 'Ficha do Paciente'}
              </h2>
            )}
            {patient?.patientCode && (
              <span className="text-[10px] font-mono text-[var(--muted-foreground)] uppercase">{patient.patientCode}</span>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-[var(--secondary)] transition-colors">
            <X className="w-5 h-5 text-[var(--muted-foreground)]" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center border-b border-[var(--border)] px-5 shrink-0">
          {(['info', 'sessions', 'documents'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab
                  ? 'border-[var(--primary)] text-[var(--primary)]'
                  : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {tab === 'info' ? 'Informações' : tab === 'sessions' ? `Sessões (${patient?.sessions.length ?? '–'})` : `Documentos (${patient?.documents.length ?? '–'})`}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="flex items-center justify-center py-16 gap-3 text-[var(--muted-foreground)]">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-sm">A carregar ficha clínica...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 text-sm">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          {patient && !loading && (
            <>
              {/* Info Tab */}
              {activeTab === 'info' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: Mail, label: 'Email', value: patient.email || '—' },
                      { icon: Phone, label: 'Telefone', value: patient.phone || '—' },
                      { icon: Calendar, label: 'Data de Nascimento', value: patient.birthDate ? formatDate(patient.birthDate) : '—' },
                      { icon: Shield, label: 'Estado', value: STATUS_LABELS[patient.status] },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-3 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)] uppercase font-semibold tracking-wider">
                          <Icon className="w-3 h-3" />
                          {label}
                        </div>
                        <p className="text-xs font-semibold text-[var(--foreground)] truncate">{value}</p>
                      </div>
                    ))}
                  </div>

                  {(patient.emergencyContactName || patient.address) && (
                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 space-y-2">
                      <h4 className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Contacto de Emergência</h4>
                      {patient.emergencyContactName && <p className="text-sm font-medium text-[var(--foreground)]">{patient.emergencyContactName}</p>}
                      {patient.emergencyContactPhone && <p className="text-xs text-[var(--muted-foreground)]">{patient.emergencyContactPhone}</p>}
                    </div>
                  )}

                  <div className="bg-[var(--secondary)]/30 rounded-xl p-4">
                    <p className="text-[10px] text-[var(--muted-foreground)] uppercase font-semibold tracking-wider">Registado em</p>
                    <p className="text-sm font-medium text-[var(--foreground)] mt-1">{formatDate(patient.createdAt)}</p>
                  </div>
                </div>
              )}

              {/* Sessions Tab */}
              {activeTab === 'sessions' && (
                <div className="space-y-3">
                  {patient.sessions.length === 0 ? (
                    <div className="py-12 text-center">
                      <Stethoscope className="w-10 h-10 text-[var(--muted-foreground)]/40 mx-auto mb-3" />
                      <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem sessões registadas</p>
                    </div>
                  ) : (
                    patient.sessions.map((s) => (
                      <div key={s.id} className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[var(--primary)]">Sessão #{s.sessionNumber}</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${SESSION_STATUS_COLORS[s.status]}`}>
                            {SESSION_STATUS_LABELS[s.status]}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {new Date(s.scheduledStartAt).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          {s.serviceAreaName && ` · ${s.serviceAreaName}`}
                        </p>
                        {s.notes.length > 0 && (
                          <p className="text-[11px] text-[var(--muted-foreground)] line-clamp-2 bg-[var(--card)] rounded-lg p-2 border border-[var(--border)]">
                            {s.notes[0].content}
                          </p>
                        )}
                        {s.documents.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {s.documents.map((d) => (
                              <a
                                key={d.id}
                                href={`/api/documents/${d.id}/download`}
                                download={d.fileName}
                                className="inline-flex items-center gap-1 px-2 py-1 bg-[var(--primary)]/10 text-[var(--primary)] text-[10px] rounded-lg hover:bg-[var(--primary)]/20 transition-colors"
                              >
                                <FileText className="w-3 h-3" />
                                {d.fileName}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Documents Tab */}
              {activeTab === 'documents' && (
                <div className="space-y-2">
                  {patient.documents.length === 0 ? (
                    <div className="py-12 text-center">
                      <FileText className="w-10 h-10 text-[var(--muted-foreground)]/40 mx-auto mb-3" />
                      <p className="text-sm font-medium text-[var(--muted-foreground)]">Sem documentos associados</p>
                    </div>
                  ) : (
                    patient.documents.map((d) => (
                      <div key={d.id} className="flex items-center justify-between bg-[var(--background)] border border-[var(--border)] rounded-xl p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[var(--foreground)] truncate max-w-[200px]">{d.fileName}</p>
                            <p className="text-[10px] text-[var(--muted-foreground)]">{formatBytes(d.sizeBytes)} · {formatDate(d.createdAt)}</p>
                          </div>
                        </div>
                        <a
                          href={`/api/documents/${d.id}/download`}
                          download={d.fileName}
                          className="px-3 py-1.5 bg-[var(--primary)] text-white text-[10px] font-semibold rounded-lg hover:opacity-90 transition-opacity"
                        >
                          Descarregar
                        </a>
                      </div>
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

// ── Main Component ──────────────────────────────────────────────────────

export default function PacientesPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'BLOCKED'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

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

      {selectedPatientId && (
        <PatientDetailModal patientId={selectedPatientId} onClose={() => setSelectedPatientId(null)} />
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
            <button onClick={() => { setSearch(''); setPage(1); }} className="absolute right-2.5 top-2.5">
              <X className="w-4 h-4 text-[var(--muted-foreground)] hover:text-[var(--foreground)]" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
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
          <button onClick={refetch} className="ml-auto text-xs font-semibold underline">Tentar novamente</button>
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
          {search && (
            <button onClick={() => setSearch('')} className="mt-2 text-xs text-[var(--primary)] hover:underline">
              Limpar pesquisa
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
              className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 shadow-xs hover:border-[var(--primary)]/50 transition-all flex flex-col justify-between space-y-4 group"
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
                  </div>
                  <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${STATUS_COLORS[patient.status]}`}>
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
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-[var(--foreground)] px-2">{page}</span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
