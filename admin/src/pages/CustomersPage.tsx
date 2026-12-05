import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Magnifier } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';

export function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    adminApi
      .getCustomers()
      .then((res) => setCustomers(res.customers || []))
      .catch(() => {});
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Customers</h1>
        <p className="font-mono text-sm text-[#8C8C96] mt-1">{customers.length} registered customers</p>
      </div>

      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 p-5">
        <div className="relative max-w-md">
          <Magnifier className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8C96] w-4 h-4" />
          <input
            type="text"
            placeholder="Search customer name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm font-mono border border-white/10 bg-black/20 text-white rounded-lg focus:outline-none focus:border-[#3B5EFF]"
          />
        </div>
      </div>

      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 overflow-x-auto">
        <table className="w-full text-left font-mono text-sm">
          <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
            <tr>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4 text-center">Orders</th>
              <th className="px-6 py-4 text-right">Total Spent</th>
              <th className="px-6 py-4 text-right">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((c) => (
              <tr
                key={c.id}
                onClick={() => navigate(`/customers/${c.id}`)}
                className="hover:bg-white/5 cursor-pointer transition-colors group"
              >
                <td className="px-6 py-4">
                  <p className="font-semibold text-white group-hover:text-[#3B5EFF] transition-colors">
                    {c.name}
                  </p>
                  <p className="text-xs text-[#8C8C96]">{c.email}</p>
                </td>
                <td className="px-6 py-4 text-center text-slate-300">{c.orderCount}</td>
                <td className="px-6 py-4 text-right font-bold text-white">{formatINR(c.totalSpent)}</td>
                <td className="px-6 py-4 text-right text-xs text-[#8C8C96]">
                  {new Date(c.createdAt).toLocaleDateString('en-IN')}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-[#8C8C96]">
                  No registered customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
