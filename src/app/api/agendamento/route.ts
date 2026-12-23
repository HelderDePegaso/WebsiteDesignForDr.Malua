import { NextRequest, NextResponse } from 'next/server';
import { createPublicBookingRequest } from '@/lib/services/sessionService';
import { isValidPhone } from '@/lib/auth/identifier';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.nome?.trim()) {
      return NextResponse.json({ success: false, message: 'O nome completo é obrigatório.' }, { status: 400 });
    }
    if (!body.telefone?.trim()) {
      return NextResponse.json({ success: false, message: 'O número de telefone é obrigatório.' }, { status: 400 });
    }
    if (!isValidPhone(body.telefone)) {
      return NextResponse.json({ success: false, message: 'O telefone deve conter apenas algarismos.' }, { status: 400 });
    }
    if (!body.mensagem?.trim()) {
      return NextResponse.json({ success: false, message: 'A mensagem / motivo da consulta é obrigatória.' }, { status: 400 });
    }

    // Process requested date/time WITHOUT ANY DEFAULT FALLBACK.
    // If the frontend does not send date/time, scheduledStartAt remains null.
    let scheduledStartAt: string | null = null;

    if (body.scheduledStartAt) {
      const parsed = new Date(body.scheduledStartAt);
      if (!isNaN(parsed.getTime())) {
        scheduledStartAt = parsed.toISOString();
      }
    } else if (body.dataConsulta?.trim()) {
      const time = body.horaConsulta?.trim() || '10:00';
      const parsed = new Date(`${body.dataConsulta.trim()}T${time}:00`);
      if (!isNaN(parsed.getTime())) {
        scheduledStartAt = parsed.toISOString();
      }
    }

    const booking = await createPublicBookingRequest({
      fullName: body.nome,
      email: body.email?.trim() || undefined,
      phone: body.telefone,
      serviceAreaId: body.serviceAreaId,
      serviceAreaName: body.servico,
      modality: body.modalidade === 'PRESENTIAL' ? 'PRESENTIAL' : 'ONLINE',
      scheduledStartAt, // null if not provided by user
      message: body.mensagem,
    });

    return NextResponse.json({
      success: true,
      message: 'O seu pedido de consulta foi registado com sucesso! Entraremos em contacto para confirmação.',
      data: booking,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao processar pedido de agendamento.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
