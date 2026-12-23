import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { getAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { getPsychologistProfile, updatePsychologistProfile } from '@/lib/services/profileService';
import { isValidPhone } from '@/lib/auth/identifier';

// ── GET /api/admin/perfil ─────────────────────────────────────────────────────
// Returns the full profile of the authenticated psychologist.

export async function GET() {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN)
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const profile = await getPsychologistProfile(payload.sub);
    if (!profile) return NextResponse.json({ message: 'Perfil não encontrado' }, { status: 404 });

    return NextResponse.json({ success: true, data: profile });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar perfil';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// ── PATCH /api/admin/perfil ───────────────────────────────────────────────────
// Saves / upserts profile data for the authenticated psychologist.

export async function PATCH(req: NextRequest) {
  try {
    const token = await getAuthCookie();
    if (!token) return NextResponse.json({ message: 'Não autorizado' }, { status: 401 });

    const payload = await verifyAuthToken(token);
    if (!payload || payload.role !== UserRole.ADMIN)
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 });

    const body = await req.json();

    const {
      fullName,
      email,
      phone,
      professionalTitle,
      bio,
      licenseNumber,
      profilePhotoUrl,
      publicContact,
      socialLinks,
    } = body;

    // Basic validation
    if (fullName !== undefined && typeof fullName !== 'string')
      return NextResponse.json({ message: 'Nome inválido.' }, { status: 400 });
    if (phone !== undefined && typeof phone !== 'string')
      return NextResponse.json({ message: 'O telefone é inválido.' }, { status: 400 });
    if (typeof phone === 'string' && phone.trim() && !isValidPhone(phone.trim()))
      return NextResponse.json({ message: 'O telefone deve conter apenas algarismos.' }, { status: 400 });

    const updated = await updatePsychologistProfile(payload.sub, {
      fullName: fullName?.trim(),
      email: email?.trim() || undefined,
      phone: phone?.trim() || undefined,
      professionalTitle: professionalTitle?.trim() ?? undefined,
      bio: bio?.trim() ?? undefined,
      licenseNumber: licenseNumber?.trim() ?? undefined,
      profilePhotoUrl: profilePhotoUrl?.trim() ?? undefined,
      publicContact: publicContact?.trim() ?? undefined,
      socialLinks: socialLinks ?? undefined,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao guardar perfil';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
