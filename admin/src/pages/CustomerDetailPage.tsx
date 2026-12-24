import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { AdminToast, useToast } from '@/components/ui/toast';
import { StatusBadge } from '@/components/StatusBadge';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast, show, dismiss } = useToast();
  const [customer, setCustomer] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    adminApi
      .getCustomer(id)
      .then((res) => {
        setCustomer(res.customer);
        setNotes(res.customer?.notes || '');
      })
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading customer…</div>;
  }

  if (!customer) {
    return (
      <div className="p-8 space-y-4 font-mono">
        <p className="text-sm text-red-400">Customer not found.</p>
        <Link to="/customers" className="text-xs text-[#3B5EFF] underline">
          ← Back to Customers
        </Link>
      </div>
    );
  }

  async function handleSaveNotes() {
    setSaving(true);
    try {
      await adminApi.updateCustomerNotes(customer.id, notes);
      show('Customer notes saved', 'success');
    } catch {
      show('Failed saving notes', 'error');
    } finally {
      setSaving(false);
    }
  }

  const orders = Array.isArray(customer.orders) ? customer.orders : [];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link to="/customers" className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-white font-display">{customer.fullName || 'Customer'}</h1>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 border border-white/15 text-slate-300">
              {customer.authProvider || 'email'}
            </span>
            {String(customer.role || '').toUpperCase() === 'ADMIN' && (
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#ED9518]/15 border border-[#ED9518]/40 text-[#ED9518]">
                Admin
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-[#8C8C96] mt-0.5">
            {customer.email}
            {customer.phone ? ` · ${customer.phone}` : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[10px] uppercase text-[#8C8C96]">Site Visits</p>
          <p className="text-2xl font-bold text-[#3B5EFF] mt-1">{Number(customer.visitCount || 0)}</p>
          <p className="font-mono text-[10px] text-[#8C8C96] mt-1">
            {customer.lastVisitedAt
              ? `Last: ${new Date(customer.lastVisitedAt).toLocaleString('en-IN')}`
              : 'Not recorded yet'}
          </p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[10px] uppercase text-[#8C8C96]">Account Logins</p>
          <p className="text-2xl font-bold text-white mt-1">{Number(customer.loginCount || 0)}</p>
          <p className="font-mono text-[10px] text-[#8C8C96] mt-1">
            {customer.lastLoginAt
              ? `Last: ${new Date(customer.lastLoginAt).toLocaleString('en-IN')}`
              : 'Never logged in'}
          </p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[10px] uppercase text-[#8C8C96]">Total Orders</p>
          <p className="text-2xl font-bold text-white mt-1">{orders.length}</p>
          <p className="font-mono text-[10px] text-[#8C8C96] mt-1">
            Joined {customer.createdAt ? new Date(customer.createdAt).toLocaleDateString('en-IN') : '—'}
          </p>
        </div>
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-4">
          <p className="font-mono text-[10px] uppercase text-[#8C8C96]">Paid Revenue</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">
            {formatINR(Number(customer.totalSpent || 0))}
          </p>
          <p className="font-mono text-[10px] text-[#8C8C96] mt-1">Verified paid orders</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-mono uppercase font-bold text-slate-300">Account Summary</h2>
          <div className="space-y-2 font-mono text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#8C8C96]">Name</span>
              <span className="text-white text-right">{customer.fullName || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#8C8C96]">Email</span>
              <span className="text-white text-right break-all">{customer.email}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#8C8C96]">Phone</span>
              <span className="text-white text-right">{customer.phone || '—'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#8C8C96]">Sign-In Type</span>
              <span className="text-white uppercase text-right">{customer.authProvider || 'email'}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-3">
            <h3 className="text-xs font-mono uppercase font-bold text-slate-300">Staff Notes</h3>
            <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button size="sm" onClick={handleSaveNotes} disabled={saving}>
              Save Notes
            </Button>
          </div>
        </div>

        <div className="lg:col-span-2 bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
          <h2 className="text-xs font-mono uppercase font-bold text-slate-300">
            What They Ordered ({orders.length} Orders)
          </h2>

          {orders.length === 0 ? (
            <p className="font-mono text-xs text-[#8C8C96] py-6">
              This customer has not placed any orders yet.
            </p>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {orders.map((o: any) => (
                <div
                  key={o.id}
                  className="p-4 rounded-xl bg-black/25 border border-white/10 space-y-3 font-mono text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/orders/${o.id}`}
                      className="font-bold text-white hover:text-[#3B5EFF] transition-colors"
                    >
                      {o.publicOrderId || `#${o.id}`} →
                    </Link>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[#8C8C96]">
                        {new Date(o.createdAt).toLocaleString('en-IN')}
                      </span>
                      <StatusBadge status={o.status || o.orderStatus || 'pending'} />
                      <StatusBadge status={o.paymentStatus || 'pending'} />
                      <span className="font-bold text-white">{formatINR(Number(o.total || 0))}</span>
                    </div>
                  </div>

                  {Array.isArray(o.items) && o.items.length > 0 && (
                    <div className="border-t border-white/5 pt-2.5 space-y-1.5">
                      {o.items.map((it: any) => (
                        <div key={it.id} className="flex items-center justify-between gap-3 text-[11px]">
                          <div className="text-slate-300">
                            <span className="text-white font-semibold">{it.name}</span>
                            {(it.variantName || it.size) && (
                              <span className="text-[#8C8C96]">
                                {' '}
                                ({[it.variantName, it.size].filter(Boolean).join(' · ')})
                              </span>
                            )}
                            <span className="text-[#8C8C96]"> × {it.quantity}</span>
                          </div>
                          <span className="text-slate-300 whitespace-nowrap">
                            {formatINR(Number(it.totalPrice || it.unitPrice * it.quantity || 0))}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
