import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { calculateLateFees } from '@/lib/transactions';

export async function POST(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { bookId, durationMonths, price } = await request.json();

    if (!bookId || !durationMonths || !price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: { owner: true },
    });

    if (!book || book.status !== 'AVAILABLE') {
      return NextResponse.json({ error: 'Book not available' }, { status: 400 });
    }

    if (book.ownerId === userId) {
      return NextResponse.json({ error: 'You cannot borrow your own book' }, { status: 400 });
    }

    const transaction = await prisma.lendingTransaction.create({
      data: {
        bookId,
        borrowerId: userId,
        lenderId: book.ownerId,
        price,
        durationMonths,
        status: 'PENDING',
      },
    });

    return NextResponse.json(transaction);
  } catch (error) {
    console.error('Transaction creation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role'); // 'lender' or 'borrower'

    const transactions = await prisma.lendingTransaction.findMany({
      where: {
        OR: [
          { borrowerId: userId },
          { lenderId: userId },
        ],
        ...(role === 'lender' ? { lenderId: userId } : {}),
        ...(role === 'borrower' ? { borrowerId: userId } : {}),
      },
      include: {
        book: true,
        lender: { select: { name: true, email: true } },
        borrower: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const transactionsWithFees = transactions.map(t => ({
      ...t,
      currentLateFees: calculateLateFees(t as any),
    }));

    return NextResponse.json(transactionsWithFees);
  } catch (error) {
    console.error('Transaction fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
