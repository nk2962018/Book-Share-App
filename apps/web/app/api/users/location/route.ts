import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

export async function POST(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { latitude, longitude } = await request.json();

    if (latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: 'Missing coordinates' }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { latitude, longitude },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Location update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
