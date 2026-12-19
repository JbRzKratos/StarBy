import * as React from 'react';
import { api } from '@/lib/api';
import site from '@/data/site.json';
import { Button } from '@/components/ui/button';

export function InvoiceViewerIsland() {
  const [data, setData] = React.useState<{ order: any; items: any[] } | null>(null);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let id = params.get('id');
    if (!id) {
      const m = window.location.pathname.match(/\/account\/orders\/([^/]+)\/invoice/);
      if (m?.[1]) id = decodeURIComponent(m[1]);
    }
    if (!id) {
      setError('Missing ?id= order reference.');
      return;
    }
    api.getOrder(id).then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <div className="p-10 text-center font-mono text-sm text-ember">{error}</div>;
  }
  if (!data) {
    return <div className="p-10 text-center font-mono text-sm text-ash">Loading invoice...</div>;
  }

  const { order, items } = data;
  const addr = order.shippingAddress || {};

  return (
    <div className="max-w-3xl mx-auto bg-white text-black rounded-2xl p-8 sm:p-12 shadow-2xl space-y-8 print:shadow-none">
      <div className="flex items-start justify-between border-b border-black/15 pb-6">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight">{site.brand.name}</h1>
          <p className="font-mono text-xs text-black/60">{site.brand.addressLine1}</p>
          <p className="font-mono text-xs text-black/60">{site.brand.addressLine2}</p>
          <p className="font-mono text-xs text-black/60">{site.brand.email} · {site.brand.phone}</p>
        </div>
        <div className="text-right font-mono text-xs">
          <div className="font-bold text-base">TAX INVOICE</div>
          <div>Order: {order.publicOrderId}</div>
          <div>Status: {order.paymentStatus.toUpperCase()}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 font-mono text-xs">
        <div>
          <div className="font-bold uppercase text-black/50 mb-1">Billed To</div>
          <div className="font-bold">{order.customerName}</div>
          <div>{addr.street}</div>
          <div>{addr.city}, {addr.state} - {addr.zip}</div>
          <div>{order.customerEmail} · {order.customerPhone}</div>
        </div>
      </div>

      <table className="w-full font-mono text-xs border-collapse">
        <thead>
          <tr className="border-b-2 border-black text-left">
            <th className="py-2">Item</th>
            <th className="py-2">Size</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-black/10">
              <td className="py-3 font-medium">{item.productName} ({item.variantName})</td>
              <td className="py-3">{item.size}</td>
              <td className="py-3 text-right">{item.quantity}</td>
              <td className="py-3 text-right font-bold">₹{Number(item.totalPrice).toLocaleString('en-IN')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-end">
        <div className="w-64 space-y-1.5 font-mono text-xs">
          <div className="flex justify-between"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{order.shippingFee > 0 ? `₹${order.shippingFee}` : 'FREE'}</span></div>
          {order.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>-₹{order.discount}</span></div>}
          <div className="flex justify-between font-bold text-base border-t border-black pt-2">
            <span>Total</span><span>₹{order.total}</span>
          </div>
        </div>
      </div>

      <div className="print:hidden pt-4 flex justify-end">
        <Button onClick={() => window.print()}>Print / Save PDF</Button>
      </div>
    </div>
  );
}
