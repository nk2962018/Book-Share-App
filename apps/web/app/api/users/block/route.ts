import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

export async function POST(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { targetUserId } = await request.json();

    if (!targetUserId) {
      return NextResponse.json({ error: 'Target user ID is required' }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        blockedUsers: {
          connect: { id: targetUserId },
        },
      },
    });

    return NextResponse.json({ message: 'User blocked successfully' });
  } catch (error) {
    console.error('Block error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { targetUserId } = await request.json();

    if (!targetUserId) {
      return NextResponse.json({ error: 'Target user ID is required' }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        blockedUsers: {
          disconnect: { id: targetUserId },
        },
      },
    });

    return NextResponse.json({ message: 'User unblocked successfully' });
  } catch (error) {
    console.error('Unblock error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
