import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowsRotateRight, Comment } from '@gravity-ui/icons';
import { adminApi } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { AdminToast, useToast } from '@/components/ui/toast';

export function BulkOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast, show, dismiss } = useToast();
  const [reqData, setReqData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminNotes, setAdminNotes] = useState('');
  const [status, setStatus] = useState('');
  const [msgText, setMsgText] = useState('');
  const [quote, setQuote] = useState({
    garmentPrice: 0,
    printingPrice: 0,
    setupFee: 0,
    packagingFee: 0,
    shippingFee: 0,
    urgencyFee: 0,
    otherFees: 0,
    discount: 0,
    tax: 0,
    notes: '',
  });

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await adminApi.getBulkOrder(id);
      setReqData(res.request);
      setAdminNotes(res.request.adminNotes || '');
      setStatus(res.request.status || 'submitted');
    } catch {
      setReqData(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <div className="p-8 font-mono text-sm text-[#8C8C96]">Loading bulk request...</div>;
  if (!reqData) return <div className="p-8 font-mono text-sm text-red-400">Request not found.</div>;

  async function handleSaveStatusAndNotes() {
    try {
      await adminApi.updateBulkOrder(reqData.id, { status, adminNotes });
      await load();
      show('Updated bulk order status & notes', 'success');
    } catch {
      show('Update failed', 'error');
    }
  }

  async function handleCreateQuote(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApi.createBulkQuote(reqData.id, quote);
      await load();
      show('Quote created & sent to customer pipeline', 'success');
    } catch {
      show('Failed to create quote', 'error');
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgText.trim()) return;
    try {
      await adminApi.sendBulkMessage(reqData.id, msgText.trim());
      setMsgText('');
      await load();
      show('Message logged', 'success');
    } catch {
      show('Failed to send message', 'error');
    }
  }

  async function handleRetryEmail() {
    try {
      await adminApi.retryBulkEmail(reqData.id);
      show('Notification email resent', 'success');
    } catch {
      show('Failed to retry email', 'error');
    }
  }

  const quoteSubtotal =
    quote.garmentPrice +
    quote.printingPrice +
    quote.setupFee +
    quote.packagingFee +
    quote.shippingFee +
    quote.urgencyFee +
    quote.otherFees;
  const quoteTotal = Math.max(0, quoteSubtotal - quote.discount + quote.tax);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/bulk-orders" className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-300">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white font-display">
              {reqData.requestNumber}
              {reqData.isUrgent && (
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  Urgent
                </span>
              )}
            </h1>
            <p className="text-xs font-mono text-[#8C8C96]">
              {reqData.contactName} · {reqData.companyName || reqData.orderType} · {reqData.email} · {reqData.phone}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleRetryEmail}>
          <ArrowsRotateRight className="w-3.5 h-3.5" /> Retry Notification Email
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Apparel Items */}
          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-mono font-bold uppercase text-white">
              Apparel Breakdown ({reqData.totalQuantity || 0} total pcs)
            </h2>
            {Array.isArray(reqData.items) && reqData.items.length > 0 ? (
              reqData.items.map((it: any, idx: number) => {
                const matrix = Array.isArray(it.sizeColorMatrix) ? it.sizeColorMatrix : Array.isArray(it.colorRows) ? it.colorRows : [];
                return (
                  <div key={idx} className="p-3 rounded-lg bg-black/25 border border-white/10 text-xs font-mono space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-white font-bold">{it.apparelType || 'Apparel Item'}</p>
                      <span className="text-[#3B5EFF] font-semibold">
                        {it.totalQuantity || it.quantity || 0} pcs
                      </span>
                    </div>
                    <p className="text-[#8C8C96]">
                      Method: {it.printingMethod || 'DTF'} · Fabric: {it.fabric || 'Standard'}
                      {it.gsm ? ` (${it.gsm})` : ''}
                    </p>
                    {Array.isArray(it.printingPlacements) && it.printingPlacements.length > 0 && (
                      <p className="text-[#8C8C96]">
                        Placements: {it.printingPlacements.join(', ')}
                      </p>
                    )}
                    {matrix.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-white/5">
                        {matrix.map((row: any, rIdx: number) => {
                          const sizesEntries = Object.entries(row?.sizes || {}).filter(([, q]) => Number(q) > 0);
                          if (sizesEntries.length === 0) return null;
                          return (
                            <div key={rIdx} className="text-[11px] text-slate-300 flex flex-wrap gap-2">
                              <span className="font-semibold text-white">{row.colorName || row.color || 'Color'}:</span>
                              {sizesEntries.map(([sz, qty]) => (
                                <span key={sz} className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10">
                                  {sz}: {String(qty)}
                                </span>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {it.designNotes && <p className="text-slate-300">Notes: {it.designNotes}</p>}
                  </div>
                );
              })
            ) : (
              <p className="text-xs font-mono text-[#8C8C96]">No itemized specs attached.</p>
            )}
          </div>

          {/* Uploaded Artworks & Specs */}
          {(Array.isArray(reqData.artworks) && reqData.artworks.length > 0) || reqData.customerNotes || reqData.shippingAddress ? (
            <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4 text-xs font-mono">
              <h2 className="text-sm font-bold uppercase text-white">Requirements & Artworks</h2>
              {reqData.customerNotes && (
                <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                  <p className="text-[#8C8C96] uppercase text-[10px] mb-1">Customer Notes</p>
                  <p className="text-slate-200 whitespace-pre-wrap">{reqData.customerNotes}</p>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[#8C8C96]">
                <div>Delivery Target: <span className="text-white">{reqData.requiredDeliveryDate ? new Date(reqData.requiredDeliveryDate).toLocaleDateString('en-IN') : 'Flexible'}</span></div>
                <div>Packaging: <span className="text-white">{reqData.packagingPreference || 'Standard'}</span></div>
                <div>Custom Labels: <span className="text-white">{reqData.customLabelOption || 'None'}</span></div>
                <div>Contact via: <span className="text-white uppercase">{reqData.contactPreference || 'whatsapp'}</span></div>
              </div>
              {reqData.shippingAddress && (
                <div className="p-3 rounded-lg bg-black/25 border border-white/10 text-slate-300">
                  <p className="text-[#8C8C96] uppercase text-[10px] mb-1">Delivery Address</p>
                  <p>
                    {[
                      reqData.shippingAddress.street,
                      reqData.shippingAddress.city,
                      reqData.shippingAddress.state,
                      reqData.shippingAddress.zip,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              )}
              {Array.isArray(reqData.artworks) && reqData.artworks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[#8C8C96] uppercase text-[10px]">Uploaded Artworks ({reqData.artworks.length})</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {reqData.artworks.map((art: any) => (
                      <a
                        key={art.id}
                        href={art.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2.5 rounded-lg bg-black/25 border border-white/10 hover:border-[#3B5EFF] transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-white font-semibold truncate">{art.fileName}</p>
                          <p className="text-[10px] text-[#8C8C96] uppercase">{art.placement} {art.printSize ? `· ${art.printSize}` : ''}</p>
                        </div>
                        <span className="text-[#3B5EFF] shrink-0">Open ↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* Quote Builder */}
          <form onSubmit={handleCreateQuote} className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-mono font-bold uppercase text-white">Generate New Quote</h2>
              <span className="text-sm font-mono font-bold text-[#3B5EFF]">
                Total: {formatINR(quoteTotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              {[
                ['garmentPrice', 'Garment Cost'],
                ['printingPrice', 'Printing Cost'],
                ['setupFee', 'Setup Fee'],
                ['packagingFee', 'Packaging'],
                ['shippingFee', 'Shipping'],
                ['urgencyFee', 'Urgency Fee'],
                ['otherFees', 'Other Fees'],
                ['discount', 'Discount'],
                ['tax', 'Tax'],
              ].map(([k, lbl]) => (
                <label key={k} className="space-y-1 block">
                  <span className="text-[#8C8C96]">{lbl} (₹)</span>
                  <Input
                    type="number"
                    value={(quote as any)[k]}
                    onChange={(e) => setQuote({ ...quote, [k]: Number(e.target.value) || 0 })}
                  />
                </label>
              ))}
            </div>
            <Textarea
              rows={2}
              placeholder="Quote terms, lead time notes..."
              value={quote.notes}
              onChange={(e) => setQuote({ ...quote, notes: e.target.value })}
            />
            <Button type="submit" size="sm">
              Create & Mark Quote Sent
            </Button>
          </form>

          {/* Messages */}
          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-mono font-bold uppercase text-white flex items-center gap-2">
              <Comment className="w-4 h-4 text-[#3B5EFF]" /> Messages & Timeline
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {(reqData.messages || []).map((m: any) => (
                <div key={m.id} className="p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs font-mono">
                  <p className="text-[#3B5EFF] font-semibold">
                    {m.senderName || m.sender} · {new Date(m.createdAt).toLocaleString('en-IN')}
                  </p>
                  <p className="text-slate-200 mt-1">{m.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <Input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Add communication log or message..."
              />
              <Button type="submit" size="sm">
                Send
              </Button>
            </form>
          </div>
        </div>

        {/* Right Controls */}
        <div className="space-y-4">
          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-3 text-xs font-mono">
            <h3 className="font-bold uppercase text-white">Status & Notes</h3>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-[#121215] border border-white/15 rounded-lg px-3 py-2 text-white"
            >
              {['submitted', 'new', 'under_review', 'need_more_info', 'quote_sent', 'approved', 'paid', 'production', 'completed', 'cancelled'].map(
                (st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ').toUpperCase()}
                  </option>
                ),
              )}
            </select>
            <Textarea
              rows={4}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Internal bulk notes..."
            />
            <Button onClick={handleSaveStatusAndNotes} className="w-full" size="sm">
              Save Changes
            </Button>
          </div>

          <div className="bg-[#1A1A1E] border border-white/10 rounded-xl p-5 space-y-2 text-xs font-mono">
            <h3 className="font-bold uppercase text-white">Sent Quotes ({(reqData.quotes || []).length})</h3>
            {(reqData.quotes || []).map((q: any) => (
              <div key={q.id} className="p-2.5 rounded bg-black/25 border border-white/10 flex justify-between">
                <span>
                  v{q.version} · {q.status}
                </span>
                <span className="font-bold text-white">{formatINR(q.total)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {toast && <AdminToast message={toast.message} type={toast.type} onDismiss={dismiss} />}
    </div>
  );
}
