import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

export async function POST(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, author, isbn, description, images, visibility } = await request.json();

    if (!title || !author) {
      return NextResponse.json({ error: 'Title and author are required' }, { status: 400 });
    }

    const book = await prisma.book.create({
      data: {
        title,
        author,
        isbn,
        description,
        images,
        visibility: visibility || 'PUBLIC',
        ownerId: userId,
      },
    });

    return NextResponse.json(book);
  } catch (error) {
    console.error('Book creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    const books = await prisma.book.findMany({
      where: {
        ...(userId ? { ownerId: userId } : { visibility: 'PUBLIC' }),
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
          },
        },
      },
    });

    return NextResponse.json(books);
  } catch (error) {
    console.error('Book fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
