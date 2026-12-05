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
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    adminApi
      .getCustomer(id)
      .then((res) => {
        setCustomer(res.customer);
        setNotes(res.customer.notes || '');
      })
      .catch(() => setCustomer(null));
  }, [id]);

  if (!customer) return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading customer...</div>;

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

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link to="/customers" className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-white font-display">{customer.fullName}</h1>
          <p className="text-xs font-mono text-[#8C8C96]">
            {customer.email} · {customer.phone}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-mono uppercase font-bold text-slate-300">Staff Notes</h2>
          <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <Button size="sm" onClick={handleSaveNotes} disabled={saving}>
            Save Notes
          </Button>
        </div>

        <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-mono uppercase font-bold text-slate-300">
            Order History ({(customer.orders || []).length})
          </h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(customer.orders || []).map((o: any) => (
              <Link
                key={o.id}
                to={`/orders/${o.id}`}
                className="flex items-center justify-between p-2.5 rounded-lg bg-black/25 border border-white/10 hover:border-white/25 text-xs font-mono"
              >
                <div>
                  <p className="font-semibold text-white">{o.publicOrderId || `#${o.id}`}</p>
                  <p className="text-[#8C8C96]">{new Date(o.createdAt).toLocaleDateString('en-IN')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.status} />
                  <span className="font-bold text-white">{formatINR(o.total)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
