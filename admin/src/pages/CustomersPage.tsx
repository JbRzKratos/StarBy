import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Magnifier } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';

type CustomerFilter = 'all' | 'registered' | 'with_orders' | 'guests';

export function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CustomerFilter>('all');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    adminApi
      .getCustomers()
      .then((res) => {
        setCustomers(Array.isArray(res.customers) ? res.customers : []);
        setError('');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load customers');
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const isGuest = String(c.id || '').startsWith('guest_') || c.authProvider === 'guest';
      const ordCount = Number(c.orderCount ?? c.ordersCount ?? 0);
      if (filter === 'registered' && isGuest) return false;
      if (filter === 'guests' && !isGuest) return false;
      if (filter === 'with_orders' && ordCount <= 0) return false;

      if (!q) return true;
      const name = String(c.name || c.fullName || '').toLowerCase();
      const email = String(c.email || '').toLowerCase();
      const phone = String(c.phone || '').toLowerCase();
      const itemsText = Array.isArray(c.orderedItems)
        ? c.orderedItems.map((it: any) => String(it?.name || '')).join(' ').toLowerCase()
        : '';
      return name.includes(q) || email.includes(q) || phone.includes(q) || itemsText.includes(q);
    });
  }, [customers, filter, search]);

  const totals = useMemo(() => {
    const registered = customers.filter(
      (c) => !String(c.id || '').startsWith('guest_') && c.authProvider !== 'guest',
    ).length;
    const withVisits = customers.filter((c) => Number(c.visitCount || 0) > 0).length;
    const totalVisits = customers.reduce((sum, c) => sum + Number(c.visitCount || 0), 0);
    const totalRevenue = customers.reduce((sum, c) => sum + Number(c.totalSpent || 0), 0);
    return { registered, withVisits, totalVisits, totalRevenue };
  }, [customers]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Customers & Accounts</h1>
        <p className="font-mono text-sm text-[#8C8C96] mt-1">
          {customers.length} total accounts · non-confidential profile, visits, logins & order history
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[11px] uppercase text-[#8C8C96]">Total Accounts</p>
          <p className="text-2xl font-bold text-white mt-1">{customers.length}</p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[11px] uppercase text-[#8C8C96]">Registered Signups</p>
          <p className="text-2xl font-bold text-white mt-1">{totals.registered}</p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[11px] uppercase text-[#8C8C96]">Tracked Visits</p>
          <p className="text-2xl font-bold text-[#3B5EFF] mt-1">
            {totals.totalVisits}{' '}
            <span className="text-xs font-mono text-[#8C8C96] font-normal">
              ({totals.withVisits} active)
            </span>
          </p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[11px] uppercase text-[#8C8C96]">Paid Revenue</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{formatINR(totals.totalRevenue)}</p>
        </div>
      </div>

      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 p-5 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Magnifier className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8C96] w-4 h-4" />
          <input
            type="text"
            placeholder="Search name, email, phone, or ordered product…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm font-mono border border-white/10 bg-black/20 text-white rounded-lg focus:outline-none focus:border-[#3B5EFF]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'registered', label: 'Registered' },
              { id: 'with_orders', label: 'Ordered' },
              { id: 'guests', label: 'Guest Checkouts' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-[#3B5EFF] text-white font-bold'
                  : 'bg-black/25 text-[#8C8C96] hover:text-white border border-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 font-mono text-xs text-red-400">
          {error}
        </div>
      )}

      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 overflow-x-auto">
        <table className="w-full text-left font-mono text-sm">
          <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
            <tr>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Visits & Logins</th>
              <th className="px-6 py-4">What They Ordered</th>
              <th className="px-6 py-4 text-right">Total Spent</th>
              <th className="px-6 py-4 text-right">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((c) => {
              const displayName = c.name || c.fullName || '—';
              const ordCount = Number(c.orderCount ?? c.ordersCount ?? 0);
              const items: Array<{ name: string; quantity: number }> = Array.isArray(c.orderedItems)
                ? c.orderedItems
                : [];
              const provider = String(c.authProvider || 'email').toLowerCase();
              return (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/customers/${encodeURIComponent(c.id)}`)}
                  className="hover:bg-white/5 cursor-pointer transition-colors group align-top"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-white group-hover:text-[#3B5EFF] transition-colors">
                        {displayName}
                      </p>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded uppercase border ${
                          provider === 'google'
                            ? 'bg-blue-500/15 border-blue-400/30 text-blue-300'
                            : provider === 'guest'
                              ? 'bg-white/5 border-white/15 text-[#8C8C96]'
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {provider}
                      </span>
                      {String(c.role || '').toUpperCase() === 'ADMIN' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded uppercase bg-[#ED9518]/15 border border-[#ED9518]/40 text-[#ED9518]">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8C8C96] mt-0.5">{c.email}</p>
                    {c.phone && <p className="text-[11px] text-slate-400 mt-0.5">{c.phone}</p>}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-xs text-white font-semibold">
                      {Number(c.visitCount || 0)} visits · {Number(c.loginCount || 0)} logins
                    </p>
                    <p className="text-[11px] text-[#8C8C96] mt-1">
                      {c.lastVisitedAt
                        ? `Last seen ${new Date(c.lastVisitedAt).toLocaleDateString('en-IN')}`
                        : 'No tracked visit yet'}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-xs text-slate-300 font-semibold">{ordCount} orders</p>
                    {items.length > 0 ? (
                      <p className="text-[11px] text-[#8C8C96] mt-1 line-clamp-2 max-w-xs">
                        {items
                          .slice(0, 3)
                          .map((it) => `${it.name} ×${it.quantity}`)
                          .join(', ')}
                        {items.length > 3 ? ` +${items.length - 3} more` : ''}
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#8C8C96]/60 mt-1">No orders yet</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-white whitespace-nowrap">
                    {formatINR(Number(c.totalSpent || 0))}
                  </td>
                  <td className="px-6 py-4 text-right text-xs text-[#8C8C96] whitespace-nowrap">
                    {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                  </td>
                </tr>
              );
            })}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-[#8C8C96]">
                  No matching customers found.
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-[#8C8C96]">
                  Loading customers…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
