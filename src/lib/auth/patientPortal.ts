import { NextRequest } from 'next/server';
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { CALL_ACCESS_COOKIE } from '@/lib/video/callAccessService';
import { PatientPortalError } from '@/lib/services/patientPortalService';

export async function requireActivePatientUserId(): Promise<string> {
  const token = await getAuthCookie();
  if (!token) throw new PatientPortalError('Inicie sessão para aceder à sua área de paciente.', 401);

  const payload = await verifyAuthToken(token);
  if (!payload) throw new PatientPortalError('A sessão expirou. Inicie sessão novamente.', 401);
  if (payload.role !== UserRole.PATIENT) {
    throw new PatientPortalError('Esta área está disponível apenas para contas de paciente.', 403);
  }

  const user = await prisma.user.findFirst({
    where: { id: payload.sub, role: UserRole.PATIENT, status: 'ACTIVE' },
    select: { id: true },
  });
  if (!user) throw new PatientPortalError('A conta de paciente está inativa ou já não existe.', 401);
  return user.id;
}

export async function resolvePatientSessionAccess(req: NextRequest) {
  const authToken = await getAuthCookie();
  if (authToken) {
    return { userId: await requireActivePatientUserId() };
  }
  return { callAccessToken: req.cookies.get(CALL_ACCESS_COOKIE)?.value };
}
