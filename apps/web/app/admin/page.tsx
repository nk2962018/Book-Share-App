import { prisma } from '@/lib/prisma';

export default async function AdminDashboard() {
  const transactions = await prisma.lendingTransaction.findMany({
    include: {
      book: true,
      lender: { select: { name: true, email: true } },
      borrower: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200">
          <thead>
            <tr>
              <th className="px-6 py-3 border-b text-left">Book</th>
              <th className="px-6 py-3 border-b text-left">Lender</th>
              <th className="px-6 py-3 border-b text-left">Borrower</th>
              <th className="px-6 py-3 border-b text-left">Status</th>
              <th className="px-6 py-3 border-b text-left">Price</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td className="px-6 py-4 border-b">{t.book.title}</td>
                <td className="px-6 py-4 border-b">{t.lender.name}</td>
                <td className="px-6 py-4 border-b">{t.borrower.name}</td>
                <td className="px-6 py-4 border-b">
                  <span className={`px-2 py-1 rounded text-xs ${
                    t.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100'
                  }`}>
                    {t.status}
                  </span>
                </td>
                <td className="px-6 py-4 border-b">${t.price}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
