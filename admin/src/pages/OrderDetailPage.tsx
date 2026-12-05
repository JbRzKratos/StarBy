import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRightFromSquare, Check } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { AdminBadge } from '@/components/ui/badge';
import { AdminToast, useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import {
  AdminPrintInvoiceButton,
  AdminDownloadInvoiceButton,
  AdminShippingLabelButton,
} from '@/components/OrderDocuments';
import { WallProductionManifest } from '@/components/WallProductionManifest';

const STATUS_STEPS = ['placed', 'processing', 'shipped', 'delivered'];
const ALL_STATUSES = [
  'pending_payment',
  'placed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast, show, dismiss } = useToast();
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [tracking, setTracking] = useState({ carrier: '', trackingNumber: '', trackingUrl: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await adminApi.getOrder(id);
      setOrder(res.order);
      setNotes(res.order.internalNotes || '');
      setTracking({
        carrier: res.order.carrier || '',
        trackingNumber: res.order.trackingNumber || '',
        trackingUrl: res.order.trackingUrl || '',
      });
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading order details...</div>;
  }

  if (!order) {
    return (
      <div className="p-8 space-y-4">
        <p className="text-red-400 font-mono">Order not found.</p>
        <Link to="/orders" className="text-sm text-[#3B5EFF] hover:underline">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const stepIndex = STATUS_STEPS.indexOf(order.status);

  async function handleStatusChange(nextStatus: string) {
    setSaving(true);
    try {
      await adminApi.updateOrderStatus(order.id, nextStatus);
      await load();
      show('Status updated', 'success');
    } catch {
      show('Failed to update status', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNotes() {
    setSaving(true);
    try {
      await adminApi.updateOrderNotes(order.id, notes);
      show('Internal notes saved', 'success');
    } catch {
      show('Failed to save notes', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTracking() {
    setSaving(true);
    try {
      await adminApi.updateOrderTracking(order.id, tracking);
      await load();
      show('Tracking saved', 'success');
    } catch {
      show('Failed to save tracking', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/orders"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white font-display">
              Order {order.publicOrderId || `#${order.id}`}
            </h1>
            <p className="text-xs font-mono text-[#8C8C96]">
              Placed {new Date(order.createdAt).toLocaleString('en-IN')} · {order.paymentProvider}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminPrintInvoiceButton orderId={order.publicOrderId || order.id} />
          <AdminDownloadInvoiceButton orderId={order.publicOrderId || order.id} />
          <AdminShippingLabelButton
            orderId={order.publicOrderId || order.id}
            customerName={order.shippingAddress?.name}
            shippingAddress={order.shippingAddress}
          />
        </div>
      </div>

      {/* Progress Tracker */}
      <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-[#8C8C96] uppercase">Order Status:</span>
            <AdminBadge variant={(order.status as any) || 'pending'} label={order.status} />
            <AdminBadge
              variant={order.paymentStatus === 'paid' ? 'paid' : 'pending'}
              label={`Payment: ${order.paymentStatus}`}
            />
          </div>
          <select
            value={order.status}
            disabled={saving}
            onChange={(e) => void handleStatusChange(e.target.value)}
            className="bg-[#121215] border border-white/15 rounded-lg px-3 py-1.5 text-xs font-mono text-white cursor-pointer"
          >
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-2">
          {STATUS_STEPS.map((st, idx) => {
            const active = stepIndex >= idx;
            return (
              <div key={st} className="space-y-1.5">
                <div
                  className={`h-2 rounded-full transition-colors ${
                    active ? 'bg-[#3B5EFF]' : 'bg-white/10'
                  }`}
                />
                <div className="flex items-center gap-1 text-[11px] font-mono uppercase">
                  {active && <Check className="w-3 h-3 text-[#3B5EFF]" />}
                  <span className={active ? 'text-white font-semibold' : 'text-[#8C8C96]'}>
                    {st}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Items & Customization */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-200">
              Line Items ({order.items.length})
            </h2>
            <div className="divide-y divide-white/10">
              {order.items.map((item: any) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {item.variantImage && (
                        <img
                          src={item.variantImage}
                          alt={item.productName}
                          className="w-14 h-14 rounded-lg object-cover border border-white/10"
                        />
                      )}
                      <div>
                        <p className="font-semibold text-white">{item.productName}</p>
                        <p className="text-xs font-mono text-[#8C8C96] mt-0.5">
                          {item.variantName} {item.size ? `· Size: ${item.size}` : ''} · Qty:{' '}
                          {item.quantity}
                        </p>
                        {item.orderCustomization?.designFileUrl && (
                          <a
                            href={item.orderCustomization.designFileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-mono text-[#3B5EFF] hover:underline mt-1"
                          >
                            Artwork File <ArrowUpRightFromSquare className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="font-mono font-bold text-white">
                      {formatINR(item.price * item.quantity)}
                    </p>
                  </div>
                  {item.customization && <WallProductionManifest customization={item.customization} />}
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-4 space-y-1.5 text-sm font-mono">
              <div className="flex justify-between text-[#8C8C96]">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-{formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#8C8C96]">
                <span>Shipping ({order.shippingMethod})</span>
                <span>{formatINR(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between text-white font-bold text-base pt-2 border-t border-white/10">
                <span>Total</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Status History */}
          {Array.isArray(order.statusHistory) && order.statusHistory.length > 0 && (
            <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-200">
                Audit Timeline
              </h2>
              <div className="space-y-2.5 text-xs font-mono">
                {order.statusHistory.map((h: any) => (
                  <div key={h.id} className="flex justify-between gap-4 border-l-2 border-[#3B5EFF] pl-3 py-1">
                    <div>
                      <p className="text-white font-semibold">
                        {h.oldStatus ? `${h.oldStatus} → ` : ''}
                        {h.newStatus}
                      </p>
                      <p className="text-[#8C8C96]">{h.note}</p>
                    </div>
                    <span className="text-[#8C8C96] shrink-0">
                      {new Date(h.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar Controls */}
        <div className="space-y-4">
          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-2 text-xs font-mono">
            <h3 className="font-bold uppercase tracking-wider text-slate-200 mb-2">
              Customer & Shipping
            </h3>
            <p className="text-white font-semibold">{order.shippingAddress?.name}</p>
            <p className="text-slate-300">{order.shippingAddress?.email}</p>
            <p className="text-slate-300">{order.shippingAddress?.phone}</p>
            <p className="text-[#8C8C96] pt-1">
              {order.shippingAddress?.street}, {order.shippingAddress?.city},{' '}
              {order.shippingAddress?.state} {order.shippingAddress?.zip}
            </p>
            {order.customer && (
              <Link
                to={`/customers/${order.customer.id}`}
                className="inline-block text-[#3B5EFF] hover:underline pt-2"
              >
                View customer profile →
              </Link>
            )}
          </div>

          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Carrier & Tracking
            </h3>
            <Input
              placeholder="Carrier (e.g. BlueDart, Delhivery)"
              value={tracking.carrier}
              onChange={(e) => setTracking({ ...tracking, carrier: e.target.value })}
            />
            <Input
              placeholder="Tracking Number"
              value={tracking.trackingNumber}
              onChange={(e) => setTracking({ ...tracking, trackingNumber: e.target.value })}
            />
            <Input
              placeholder="Tracking URL"
              value={tracking.trackingUrl}
              onChange={(e) => setTracking({ ...tracking, trackingUrl: e.target.value })}
            />
            <Button onClick={handleSaveTracking} disabled={saving} className="w-full" size="sm">
              Save Tracking
            </Button>
          </div>

          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
              Internal Staff Notes
            </h3>
            <Textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Production notes, QC details, special requests..."
            />
            <Button onClick={handleSaveNotes} disabled={saving} variant="secondary" className="w-full" size="sm">
              Save Notes
            </Button>
          </div>
        </div>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
