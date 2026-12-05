import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Magnifier,
  ChevronDown,
  ChevronUp,
  Person,
  Handset,
  Envelope,
  MapPin,
  Box,
  ArrowRight,
} from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { AdminBadge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { AdminToast, useToast } from '@/components/ui/toast';
import {
  AdminPrintInvoiceButton,
  AdminDownloadInvoiceButton,
  AdminShippingLabelButton,
} from '@/components/OrderDocuments';

type OrderStatus =
  | 'pending_payment'
  | 'placed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

interface OrderRow {
  id: string;
  publicOrderId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress?: {
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
    phone?: string;
    email?: string;
  };
  status: string;
  paymentStatus: string;
  paymentProvider?: string;
  total: number;
  itemCount: number;
  createdAt: string;
  couponCode: string | null;
  discount: number;
  shippingMethod: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  items?: {
    id: string;
    productName: string;
    quantity: number;
    size?: string | null;
    price: number;
    totalPrice?: number;
    artworkUrl?: string | null;
  }[];
}

const STATUS_OPTIONS: OrderStatus[] = [
  'pending_payment',
  'placed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export function OrdersPage() {
  const { toast, show, dismiss } = useToast();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ orderId: string; status: OrderStatus } | null>(null);
  const PAGE_SIZE = 20;

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getOrders();
      setOrders(res.orders || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const handler = () => void load();
    window.addEventListener('admin-refresh', handler);
    return () => window.removeEventListener('admin-refresh', handler);
  }, [load]);

  const filtered = orders
    .filter((o) => filter === 'all' || o.status === filter)
    .filter((o) => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (
        o.id.toLowerCase().includes(s) ||
        (o.publicOrderId && o.publicOrderId.toLowerCase().includes(s)) ||
        o.customerName.toLowerCase().includes(s) ||
        o.customerEmail.toLowerCase().includes(s) ||
        (o.customerPhone && o.customerPhone.toLowerCase().includes(s)) ||
        (o.shippingAddress?.city && o.shippingAddress.city.toLowerCase().includes(s))
      );
    })
    .sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortDir === 'desc' ? -diff : diff;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function handleConfirm() {
    if (!confirm) return;
    try {
      await adminApi.updateOrderStatus(confirm.orderId, confirm.status);
      setOrders((prev) =>
        prev.map((o) => (o.id === confirm.orderId ? { ...o, status: confirm.status } : o)),
      );
      show('Order status updated', 'success');
    } catch {
      show('Failed to update status', 'error');
    } finally {
      setConfirm(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Orders Manager</h1>
        <p className="text-sm text-slate-300 font-mono mt-1">
          {orders.length} total orders · Click any order row to view customer details & customization
        </p>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Magnifier className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by order ID, customer name, phone, email, city…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 text-sm font-mono bg-black/25 border border-white/15 rounded-lg text-white focus:outline-none focus:border-[#3B5EFF]"
            />
          </div>
          <button
            onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            className="px-3.5 py-2 text-xs font-mono bg-white/5 hover:bg-white/10 border border-white/15 rounded-lg text-slate-200 cursor-pointer"
          >
            Sort: {sortDir === 'desc' ? 'Newest First' : 'Oldest First'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              onClick={() => {
                setFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                filter === st
                  ? 'bg-[#3B5EFF] text-white font-semibold'
                  : 'bg-black/25 text-slate-400 hover:text-white border border-white/10'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-[#1A1A1E] rounded-xl border border-white/10 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-sm">
            <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
              <tr>
                <th className="px-4 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#8C8C96]">
                    Loading orders...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-[#8C8C96]">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                paginated.map((o) => {
                  const expanded = expandedOrderId === o.id;
                  return (
                    <React.Fragment key={o.id}>
                      <tr
                        onClick={() => setExpandedOrderId(expanded ? null : o.id)}
                        className="hover:bg-white/5 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-4 font-bold text-white whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {expanded ? (
                              <ChevronUp className="w-4 h-4 text-[#3B5EFF]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                            <span>{o.publicOrderId || `#${o.id}`}</span>
                          </div>
                          <p className="text-[11px] font-normal text-[#8C8C96] ml-6 mt-0.5">
                            {new Date(o.createdAt).toLocaleDateString('en-IN')}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-white">{o.customerName}</p>
                          <p className="text-xs text-[#8C8C96]">{o.customerEmail}</p>
                        </td>
                        <td className="px-4 py-4 text-slate-300">{o.itemCount} items</td>
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={o.status}
                            onChange={(e) =>
                              setConfirm({ orderId: o.id, status: e.target.value as OrderStatus })
                            }
                            className="bg-[#121215] border border-white/15 rounded-md px-2 py-1 text-xs text-white focus:outline-none focus:border-[#3B5EFF] cursor-pointer"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st.replace(/_/g, ' ').toUpperCase()}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-4">
                          <AdminBadge
                            variant={o.paymentStatus === 'paid' ? 'paid' : 'pending'}
                            label={`${o.paymentStatus} · ${o.paymentProvider || 'Cashfree'}`}
                          />
                        </td>
                        <td className="px-4 py-4 text-right font-bold text-white">
                          {formatINR(o.total)}
                        </td>
                        <td className="px-4 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <Link
                            to={`/orders/${o.id}`}
                            className="inline-flex items-center gap-1 text-xs text-[#3B5EFF] hover:underline font-semibold"
                          >
                            Manage <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="bg-black/30">
                          <td colSpan={7} className="px-6 py-5 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              <div className="p-3.5 rounded-lg bg-[#121215] border border-white/10 space-y-1.5">
                                <p className="text-[#8C8C96] uppercase font-bold mb-2">Customer Info</p>
                                <p className="flex items-center gap-2 text-white">
                                  <Person className="w-3.5 h-3.5 text-[#3B5EFF]" /> {o.customerName}
                                </p>
                                <p className="flex items-center gap-2 text-slate-300">
                                  <Envelope className="w-3.5 h-3.5 text-slate-400" /> {o.customerEmail}
                                </p>
                                <p className="flex items-center gap-2 text-slate-300">
                                  <Handset className="w-3.5 h-3.5 text-slate-400" />{' '}
                                  {o.customerPhone || '—'}
                                </p>
                              </div>

                              <div className="p-3.5 rounded-lg bg-[#121215] border border-white/10 space-y-1.5">
                                <p className="text-[#8C8C96] uppercase font-bold mb-2">
                                  Shipping Address
                                </p>
                                <p className="flex items-start gap-2 text-slate-300">
                                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                  <span>
                                    {o.shippingAddress?.street || '—'}, {o.shippingAddress?.city || ''}{' '}
                                    {o.shippingAddress?.state || ''} {o.shippingAddress?.zip || ''}
                                  </span>
                                </p>
                                {o.trackingNumber && (
                                  <p className="text-amber-300 pt-1">
                                    Tracking: {o.carrier} · {o.trackingNumber}
                                  </p>
                                )}
                              </div>

                              <div className="p-3.5 rounded-lg bg-[#121215] border border-white/10 space-y-2">
                                <p className="text-[#8C8C96] uppercase font-bold">Documents</p>
                                <div className="flex flex-wrap gap-2">
                                  <AdminPrintInvoiceButton orderId={o.publicOrderId || o.id} variant="compact" />
                                  <AdminDownloadInvoiceButton orderId={o.publicOrderId || o.id} variant="compact" />
                                  <AdminShippingLabelButton
                                    orderId={o.publicOrderId || o.id}
                                    customerName={o.customerName}
                                    shippingAddress={o.shippingAddress}
                                  />
                                </div>
                              </div>
                            </div>

                            {o.items && o.items.length > 0 && (
                              <div className="space-y-2">
                                <p className="text-xs uppercase font-bold text-[#8C8C96] flex items-center gap-1.5">
                                  <Box className="w-3.5 h-3.5" /> Order Line Items
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                  {o.items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="p-2.5 rounded-lg bg-[#121215] border border-white/10 flex items-center justify-between text-xs"
                                    >
                                      <div className="min-w-0">
                                        <p className="font-semibold text-white truncate">
                                          {item.productName}
                                        </p>
                                        <p className="text-[#8C8C96]">
                                          Qty {item.quantity} {item.size ? `· ${item.size}` : ''}
                                        </p>
                                      </div>
                                      <span className="font-bold text-white ml-2">
                                        {formatINR(item.totalPrice || item.price * item.quantity)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between text-xs font-mono">
            <span className="text-[#8C8C96]">
              Page {page} of {totalPages} ({filtered.length} orders)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded bg-white/5 border border-white/10 text-white disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded bg-white/5 border border-white/10 text-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {confirm && (
        <ConfirmDialog
          title="Update Order Status"
          description={`Change order #${confirm.orderId} status to ${confirm.status.replace(/_/g, ' ').toUpperCase()}?`}
          confirmLabel="Update Status"
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
