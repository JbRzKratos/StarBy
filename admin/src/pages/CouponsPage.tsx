import { useEffect, useState, useCallback } from 'react';
import { Plus, TrashBin, Ticket } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { AdminToast, useToast } from '@/components/ui/toast';

export function CouponsPage() {
  const { toast, show, dismiss } = useToast();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 0,
    maxUses: '',
    isActive: true,
  });

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getCoupons();
      setCoupons(res.coupons || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApi.createCoupon({
        ...form,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
      });
      setShowForm(false);
      setForm({ code: '', discountType: 'percentage', discountValue: 10, minOrderValue: 0, maxUses: '', isActive: true });
      await load();
      show('Coupon created', 'success');
    } catch (err: any) {
      show(err?.message || 'Failed creating coupon', 'error');
    }
  }

  async function handleToggle(c: any) {
    try {
      await adminApi.updateCoupon(c.id, { isActive: !c.isActive });
      setCoupons((prev) => prev.map((x) => (x.id === c.id ? { ...x, isActive: !c.isActive } : x)));
      show(`Coupon ${!c.isActive ? 'activated' : 'paused'}`, 'success');
    } catch {
      show('Failed updating coupon', 'error');
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await adminApi.deleteCoupon(deleteId);
      setCoupons((prev) => prev.filter((x) => x.id !== deleteId));
      show('Coupon deleted', 'success');
    } catch {
      show('Delete failed', 'error');
    } finally {
      setDeleteId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Coupons & Discounts</h1>
          <p className="text-sm text-[#8C8C96] font-mono mt-1">{coupons.length} promo codes</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" /> Create Coupon
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            required
            placeholder="Code (e.g. DROP20)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          />
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
            className="h-9 rounded-lg border border-white/15 bg-black/25 px-3 text-sm text-white"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Flat Amount (₹)</option>
          </select>
          <Input
            type="number"
            placeholder="Value"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) || 0 })}
          />
          <Input
            type="number"
            placeholder="Min Order (₹)"
            value={form.minOrderValue}
            onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) || 0 })}
          />
          <Input
            type="number"
            placeholder="Max Uses (optional)"
            value={form.maxUses}
            onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm">Save</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl overflow-hidden">
        <table className="w-full text-left font-mono text-sm">
          <thead className="bg-[#121215] border-b border-white/10 text-xs text-slate-300 uppercase">
            <tr>
              <th className="px-6 py-4">Code</th>
              <th className="px-6 py-4">Discount</th>
              <th className="px-6 py-4">Min Order</th>
              <th className="px-6 py-4">Active</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-white/5">
                <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#3B5EFF]" />
                  {c.code}
                </td>
                <td className="px-6 py-4 text-slate-200">
                  {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                </td>
                <td className="px-6 py-4 text-[#8C8C96]">₹{c.minOrderValue || 0}</td>
                <td className="px-6 py-4">
                  <Switch checked={c.isActive} onCheckedChange={() => handleToggle(c)} />
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => setDeleteId(c.id)}
                    className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                  >
                    <TrashBin className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-[#8C8C96]">
                  No promo codes created yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {deleteId && (
        <ConfirmDialog
          title="Delete Coupon"
          description="Delete this coupon permanently?"
          confirmLabel="Delete"
          destructive
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
