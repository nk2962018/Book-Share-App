import { LendingTransaction } from '@book-share/database';

const LATE_FEE_PER_DAY = 1.0;

export function calculateLateFees(transaction: LendingTransaction): number {
  if (!transaction.endDate || transaction.status === 'RETURNED' || transaction.status === 'CANCELLED') {
    return 0;
  }

  const today = new Date();
  const endDate = new Date(transaction.endDate);

  if (today > endDate) {
    const diffTime = Math.abs(today.getTime() - endDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays * LATE_FEE_PER_DAY;
  }

  return 0;
}
