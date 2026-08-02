import { NextRequest, NextResponse } from 'next/server';
import { getPatients, createPatient } from '@/lib/services/patientService';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { Gender, PatientOnboardingStatus } from '@prisma/client';

export async function GET(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });
    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== 'ADMIN') return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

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
    if (!payload || payload.role !== 'ADMIN') return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();
    const {
      fullName, email, phone, password,
      birthDate, gender, address,
      emergencyContactName, emergencyContactPhone,
      onboardingStatus,
    } = body;

    // Validation
    if (!fullName?.trim()) return NextResponse.json({ message: 'O nome completo é obrigatório.' }, { status: 400 });
    if (!email?.trim()) return NextResponse.json({ message: 'O e-mail é obrigatório.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ message: 'Formato de e-mail inválido.' }, { status: 400 });
    if (gender && !Object.values(Gender).includes(gender)) return NextResponse.json({ message: 'Género inválido.' }, { status: 400 });

    const patient = await createPatient({
      fullName,
      email,
      phone,
      password,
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

