import { NextRequest, NextResponse } from 'next/server';
import { getPatients, createPatient } from '@/lib/services/patientService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { Gender, PatientOnboardingStatus } from '@prisma/client';
import { hasClinicalAccess } from '@/lib/auth/permissions';
import { isValidPhone } from '@/lib/auth/identifier';

export async function GET(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const { searchParams } = req.nextUrl;
    const search = searchParams.get('search') || undefined;
    const status = (searchParams.get('status') as 'ALL' | 'ACTIVE' | 'INACTIVE' | 'BLOCKED') || 'ALL';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '12', 10);

    const result = await getPatients({ search, status, page, limit });
    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao listar pacientes';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || !hasClinicalAccess(payload.role)) return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const {
      fullName, email, phone, password, createAccount,
      birthDate, gender, address,
      emergencyContactName, emergencyContactPhone,
      onboardingStatus,
    } = body;

    // Validation
    if (!fullName?.trim()) return NextResponse.json({ message: 'O nome completo é obrigatório.' }, { status: 400 });
    if (email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ message: 'Formato de e-mail inválido.' }, { status: 400 });
    if (createAccount !== false && !email?.trim() && !phone?.trim()) return NextResponse.json({ message: 'Informe e-mail ou telefone para criar a conta.' }, { status: 400 });
    if (!phone?.trim()) return NextResponse.json({ message: 'O telefone é obrigatório para a ficha do paciente.' }, { status: 400 });
    if (!isValidPhone(phone)) return NextResponse.json({ message: 'O telefone deve conter apenas algarismos.' }, { status: 400 });
    if (emergencyContactPhone?.trim() && !isValidPhone(emergencyContactPhone)) {
      return NextResponse.json({ message: 'O telefone de emergência deve conter apenas algarismos.' }, { status: 400 });
    }
    if (gender && !Object.values(Gender).includes(gender)) return NextResponse.json({ message: 'Género inválido.' }, { status: 400 });

    const patient = await createPatient({
      fullName,
      email,
      phone,
      password,
      createAccount: createAccount !== false,
      birthDate,
      gender: gender as Gender | undefined,
      address,
      emergencyContactName,
      emergencyContactPhone,
      onboardingStatus: onboardingStatus as PatientOnboardingStatus | undefined,
    });

    return NextResponse.json({ success: true, data: patient }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao criar paciente';
    const status = message.includes('Já existe') ? 409 : 500;
    return NextResponse.json({ success: false, message }, { status });
  }
}

