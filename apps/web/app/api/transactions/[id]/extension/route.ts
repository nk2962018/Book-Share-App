import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { headers } from 'next/headers';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { additionalDays, additionalPrice } = await request.json();

    const transaction = await prisma.lendingTransaction.findUnique({
      where: { id: params.id },
    });

    if (!transaction || transaction.borrowerId !== userId) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    const extension = await prisma.extension.create({
      data: {
        transactionId: params.id,
        additionalDays,
        additionalPrice,
        status: 'PENDING',
      },
    });

    return NextResponse.json(extension);
  } catch (error) {
    console.error('Extension request error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const userId = headers().get('x-user-id');
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { extensionId, status } = await request.json(); // status: 'APPROVED' or 'REJECTED'

    const transaction = await prisma.lendingTransaction.findUnique({
      where: { id: params.id },
    });

    if (!transaction || transaction.lenderId !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const updatedExtension = await prisma.extension.update({
      where: { id: extensionId },
      data: { status },
    });

    if (status === 'APPROVED') {
      // Update transaction end date
      const newEndDate = new Date(transaction.endDate || new Date());
      newEndDate.setDate(newEndDate.getDate() + updatedExtension.additionalDays);

      await prisma.lendingTransaction.update({
        where: { id: params.id },
        data: {
          endDate: newEndDate,
          price: { increment: updatedExtension.additionalPrice },
        },
      });
    }

    return NextResponse.json(updatedExtension);
  } catch (error) {
    console.error('Extension update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
