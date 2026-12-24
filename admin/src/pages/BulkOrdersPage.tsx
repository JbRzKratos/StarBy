import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Magnifier, Comment, ArrowUpRightFromSquare, ChevronRight } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';

interface BulkRow {
  id: string;
  requestNumber: string;
  customerName: string;
  companyName: string | null;
  email: string;
  phone: string;
  orderType: string;
  totalQuantity: number;
  apparelTypesSummary: string;
  requiredDeliveryDate: string;
  isUrgent: boolean;
  status: string;
  createdAt: string;
  latestQuoteTotal: number | null;
  latestQuoteVersion: number | null;
}

export function BulkOrdersPage() {
  const [orders, setOrders] = useState<BulkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getBulkOrders();
      setOrders(res.orders || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const metrics = useMemo(() => {
    const total = orders.length;
    const newCount = orders.filter((o) => ['new', 'submitted', 'under_review'].includes(o.status)).length;
    const quoteSent = orders.filter((o) => o.status === 'quote_sent').length;
    const activeProd = orders.filter((o) => ['approved', 'paid', 'production'].includes(o.status)).length;
    const totalUnits = orders.reduce((s, o) => s + (o.totalQuantity || 0), 0);
    return { total, newCount, quoteSent, activeProd, totalUnits };
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        o.requestNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.companyName || '').toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Bulk & Custom Orders</h1>
        <p className="text-sm text-[#8C8C96] font-mono mt-1">
          Corporate, college, event & merch bulk apparel requests and quote pipeline
        </p>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Requests', value: metrics.total },
          { label: 'New / Review', value: metrics.newCount },
          { label: 'Quotes Sent', value: metrics.quoteSent },
          { label: 'Approved / Prod', value: metrics.activeProd },
          { label: 'Pipeline Units', value: metrics.totalUnits.toLocaleString('en-IN') },
        ].map((m) => (
          <div key={m.label} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
            <p className="text-[11px] font-mono uppercase text-[#8C8C96]">{m.label}</p>
            <p className="text-xl font-bold font-mono text-white mt-1">{m.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[240px]">
          <Magnifier className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C8C96]" />
          <input
            type="text"
            placeholder="Search request code, company, customer, phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm font-mono bg-black/25 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#3B5EFF]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#121215] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono text-white"
        >
          <option value="all">All Statuses</option>
          {['submitted', 'new', 'under_review', 'quote_sent', 'approved', 'production', 'completed', 'cancelled'].map(
            (st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ').toUpperCase()}
              </option>
            ),
          )}
        </select>
      </div>

      {/* Table */}
      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
              <tr>
                <th className="px-4 py-3.5">Request</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Apparel & Qty</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Latest Quote</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-[#8C8C96]">
                    Loading bulk requests...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-[#8C8C96]">
                    No bulk order requests found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const cleanPhone = r.phone.replace(/\D/g, '');
                  const waHref = cleanPhone
                    ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(`Hi ${r.customerName}, regarding Fregoro bulk order ${r.requestNumber}`)}`
                    : null;
                  return (
                    <tr key={r.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-4">
                        <p className="font-bold text-white">{r.requestNumber}</p>
                        <p className="text-xs text-[#8C8C96]">{r.orderType}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-white">{r.customerName}</p>
                        <p className="text-xs text-[#8C8C96]">
                          {r.companyName ? `${r.companyName} · ` : ''}
                          {r.email}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-white">{r.totalQuantity} units</p>
                        <p className="text-xs text-[#8C8C96] truncate max-w-[200px]">
                          {r.apparelTypesSummary}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs uppercase bg-[#3B5EFF]/15 text-[#3B5EFF] border border-[#3B5EFF]/30">
                          {r.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-white">
                        {r.latestQuoteTotal != null && r.latestQuoteVersion != null
                          ? `${formatINR(r.latestQuoteTotal)} (v${r.latestQuoteVersion})`
                          : '—'}
                      </td>
                      <td className="px-4 py-4 text-right space-x-2">
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/30 text-xs"
                          >
                            <Comment className="w-3.5 h-3.5" /> WA <ArrowUpRightFromSquare className="w-3 h-3" />
                          </a>
                        )}
                        <Link
                          to={`/bulk-orders/${r.id}`}
                          className="inline-flex items-center gap-1 text-xs text-[#3B5EFF] hover:underline font-semibold"
                        >
                          Open <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
