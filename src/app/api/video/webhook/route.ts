import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { VideoSessionStatus } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    // Optional webhook secret check if configured
    const webhookSecret = process.env.DAILY_WEBHOOK_SECRET;
    if (webhookSecret) {
      const authHeader = req.headers.get('authorization');
      if (authHeader !== `Bearer ${webhookSecret}`) {
        return NextResponse.json({ success: false, message: 'Assinatura inválida' }, { status: 401 });
      }
    }

    const payload = await req.json();
    const { event, room_name } = payload;

    if (!room_name) {
      return NextResponse.json({ success: true, message: 'Evento ignorado (sem room_name)' });
    }

    // Idempotent processing of relevant Daily events
    if (event === 'participant.joined') {
      const videoSession = await prisma.videoSession.findUnique({ where: { roomName: room_name } });
      if (videoSession && videoSession.status !== VideoSessionStatus.ACTIVE) {
        await prisma.videoSession.update({
          where: { id: videoSession.id },
          data: { status: VideoSessionStatus.ACTIVE },
        });
      }
    } else if (event === 'room.ejected' || event === 'recording.completed') {
      console.log(`[Daily Webhook] Recebido evento ${event} para sala ${room_name}`);
    }

    return NextResponse.json({ success: true, received: true });
  } catch (error: unknown) {
    console.error('[Daily Webhook] Erro ao processar webhook:', error);
    return NextResponse.json({ success: false, message: 'Erro no processamento' }, { status: 500 });
  }
}
