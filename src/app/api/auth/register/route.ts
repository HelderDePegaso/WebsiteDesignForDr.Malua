import { NextRequest, NextResponse } from 'next/server';
import { registerUser } from '@/lib/auth/service';
import { setAuthCookie } from '@/lib/auth/cookies';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fullName, email, phoneNumber, password, confirmPassword } = body || {};

    const { user, token } = await registerUser({
      fullName,
      email,
      phoneNumber,
      password,
      confirmPassword,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Erro ao registrar utilizador.';
    return NextResponse.json(
      { message: errorMessage },
      { status: 400 }
    );
  }
}
