"use client";

import { useState } from "react";
import { ArrowRight, Heart } from "lucide-react";

export default function ContactForm() {
  const [data, setData] = useState({ nome: "", email: "", telefone: "", mensagem: "", servico: "" });
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 border border-[var(--border)] bg-[var(--background)]">
        <div className="w-12 h-12 bg-[var(--secondary)] flex items-center justify-center mb-5">
          <Heart size={20} className="text-[var(--accent)]" />
        </div>
        <h3 className="font-[family-name:var(--font-fraunces)] text-2xl text-[var(--primary)] mb-2">Mensagem recebida.</h3>
        <p className="text-sm text-[var(--muted-foreground)] max-w-xs">
          Responderei em até 24 horas. Obrigado pela confiança — o primeiro passo é sempre o mais corajoso.
        </p>
      </div>
    );
  }

  const field = "w-full bg-[var(--input-bg)] border border-[var(--border)] px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--ring)]";

  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="bg-[var(--background)] border border-[var(--border)] p-8 md:p-10 space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5">Nome completo</label>
          <input type="text" required value={data.nome} onChange={(e) => setData({ ...data, nome: e.target.value })} className={field} placeholder="Maria da Silva" />
        </div>
        <div>
          <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5">Telefone</label>
          <input type="tel" value={data.telefone} onChange={(e) => setData({ ...data, telefone: e.target.value })} className={field} placeholder="+351 912 000 000" />
        </div>
      </div>
      <div>
        <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5">Email</label>
        <input type="email" required value={data.email} onChange={(e) => setData({ ...data, email: e.target.value })} className={field} placeholder="maria@email.com" />
      </div>
      <div>
        <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5">Serviço de interesse</label>
        <select value={data.servico} onChange={(e) => setData({ ...data, servico: e.target.value })} className={`${field} appearance-none`}>
          <option value="">Selecionar...</option>
          <option>Psicoterapia Individual</option>
          <option>Terapia de Casal</option>
          <option>Psicologia Infantil e Juvenil</option>
          <option>Avaliação Psicológica</option>
          <option>Chamada de orientação gratuita (15 min)</option>
        </select>
      </div>
      <div>
        <label className="text-xs tracking-wider uppercase text-[var(--muted-foreground)] block mb-1.5">Mensagem</label>
        <textarea rows={4} value={data.mensagem} onChange={(e) => setData({ ...data, mensagem: e.target.value })} className={`${field} resize-none`} placeholder="Descreva brevemente o que o traz até aqui..." />
      </div>
      <button type="submit" className="w-full bg-[var(--primary)] text-[var(--primary-foreground)] py-3 text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
        Enviar Pedido de Consulta <ArrowRight size={14} />
      </button>
      <p className="text-[11px] text-[var(--muted-foreground)] text-center leading-relaxed">
        Os seus dados são confidenciais e protegidos pelo sigilo profissional. Nunca são partilhados com terceiros.
      </p>
    </form>
  );
}
