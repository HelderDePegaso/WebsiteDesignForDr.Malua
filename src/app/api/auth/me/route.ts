import { NextResponse } from 'next/server';
import { getAuthCookie, removeAuthCookie } from '@/lib/auth/cookies';
import { verifyAuthToken } from '@/lib/auth/jwt';
import { getUserById } from '@/lib/auth/service';

export async function GET() {
  try {
    const token = await getAuthCookie();

    if (!token) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const payload = await verifyAuthToken(token);
    if (!payload || !payload.sub) {
      await removeAuthCookie();
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const user = await getUserById(payload.sub);
    if (!user) {
      await removeAuthCookie();
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Error in /api/auth/me:', error);
    await removeAuthCookie();
    return NextResponse.json({ user: null }, { status: 401 });
  }
}
