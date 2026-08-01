import { NextRequest, NextResponse } from 'next/server';
import { loginUser } from '@/lib/auth/service';
import { setAuthCookie } from '@/lib/auth/cookies';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password } = body || {};

    if (!identifier || !password) {
      return NextResponse.json(
        { message: 'Por favor, preencha o e-mail/telefone e a palavra-passe.' },
        { status: 400 }
      );
    }

    const { user, token } = await loginUser(identifier, password);
    await setAuthCookie(token);

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Credenciais inválidas';
    return NextResponse.json(
      { message: errorMessage },
      { status: 401 }
    );
  }
}
