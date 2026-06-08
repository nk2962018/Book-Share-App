import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Pusher from 'pusher';

const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.PUSHER_CLUSTER!,
  useTLS: true,
});

const PHONE_NUMBER_REGEX = /\b(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

export async function POST(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { receiverId, content } = await request.json();

    if (!receiverId || !content) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    // Safety Filter: Check for phone numbers
    if (PHONE_NUMBER_REGEX.test(content)) {
      return NextResponse.json({ error: 'Sharing phone numbers is not allowed for safety reasons.' }, { status: 403 });
    }

    // Check if blocked
    const isBlocked = await prisma.user.findFirst({
      where: {
        id: receiverId,
        blockedBy: { some: { id: userId } },
      },
    });

    if (isBlocked) {
      return NextResponse.json({ error: 'You cannot send messages to this user.' }, { status: 403 });
    }

    const message = await prisma.chatMessage.create({
      data: {
        content,
        senderId: userId,
        receiverId,
      },
      include: {
        sender: { select: { name: true } },
      },
    });

    // Trigger Pusher event
    await pusher.trigger(`chat-${receiverId}`, 'new-message', message);
    await pusher.trigger(`chat-${userId}`, 'new-message', message);

    return NextResponse.json(message);
  } catch (error) {
    console.error('Chat error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const otherUserId = searchParams.get('otherUserId');

    if (!otherUserId) {
      return NextResponse.json({ error: 'Other user ID required' }, { status: 400 });
    }

    const messages = await prisma.chatMessage.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json(messages);
  } catch (error) {
    console.error('Fetch messages error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
