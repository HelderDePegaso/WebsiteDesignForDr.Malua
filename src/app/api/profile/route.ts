import { NextResponse } from 'next/server';
import { getPublicPsychologistProfile } from '@/lib/services/profileService';

// ── GET /api/profile ──────────────────────────────────────────────────────────
// Public endpoint — returns the psychologist's profile for the homepage.
// No authentication required.

export async function GET() {
  try {
    const profile = await getPublicPsychologistProfile();
    if (!profile) {
      return NextResponse.json({ success: false, message: 'Perfil não encontrado' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: profile });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar perfil público';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
