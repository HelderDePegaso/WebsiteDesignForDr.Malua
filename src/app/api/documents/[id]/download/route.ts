import { NextRequest, NextResponse } from 'next/server';
import { getDocumentAccessInfo, getDocumentForDownload } from '@/lib/services/documentService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { UserRole } from '@prisma/client';
import { CALL_ACCESS_COOKIE, getCallGrant } from '@/lib/video/callAccessService';
import prisma from '@/lib/prisma';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const token = await getAuthCookie();
    const payload = token ? await verifyAuthToken(token) : null;
    if (token && !payload) return NextResponse.json({ message: 'Token inválido' }, { status: 401 });

    const { id } = await params;
    const accessInfo = await getDocumentAccessInfo(id);

    if (!accessInfo) {
      return NextResponse.json({ message: 'Documento não encontrado.' }, { status: 404 });
    }

    let authorized = false;
    if (payload?.role === UserRole.PATIENT) {
      const activePatient = await prisma.user.findFirst({
        where: { id: payload.sub, role: UserRole.PATIENT, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!activePatient) return NextResponse.json({ message: 'A conta de paciente está inativa.' }, { status: 403 });
      authorized = accessInfo.patientUserId === payload.sub;
      if (!authorized && accessInfo.sessionId) {
        const session = await prisma.session.findFirst({
          where: {
            id: accessInfo.sessionId,
            OR: [
              { patientUserId: payload.sub },
              { patientRecord: { is: { accountUserId: payload.sub } } },
            ],
          },
          select: { id: true },
        });
        authorized = Boolean(session);
      }
    } else if (payload && hasClinicalAccess(payload.role)) {
      if (payload.role === UserRole.ADMIN) {
        authorized = true;
      } else {
        authorized = accessInfo.uploadedByUserId === payload.sub;
        if (accessInfo.sessionId) {
          const session = await prisma.session.findFirst({
            where: { id: accessInfo.sessionId, psychologistUserId: payload.sub },
            select: { id: true },
          });
          authorized = authorized || Boolean(session);
        }
      }
    } else if (!payload && accessInfo.sessionId) {
      const callAccessToken = req.cookies.get(CALL_ACCESS_COOKIE)?.value;
      authorized = Boolean(await getCallGrant(
        callAccessToken,
        { sessionId: accessInfo.sessionId },
        { allowEndedSessionView: true },
      ));
    }

    if (!authorized) {
      return NextResponse.json({ message: 'Documento não encontrado.' }, { status: 404 });
    }

    const doc = await getDocumentForDownload(id);
    if (!doc) return NextResponse.json({ message: 'Documento não encontrado.' }, { status: 404 });

    return new NextResponse(doc.buffer, {
      status: 200,
      headers: {
        'Content-Type': doc.mimeType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(doc.fileName)}"`,
        'Content-Length': String(doc.sizeBytes),
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao descarregar documento';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
