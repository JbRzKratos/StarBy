import { useState } from 'react';
import { Printer, ArrowDownToLine, Check, ArrowsRotateRight } from '@gravity-ui/icons';
import { getApiBase, getAuthToken } from '@/lib/api';

async function openServerPdf(path: string, downloadFilename?: string): Promise<boolean> {
  try {
    const token = getAuthToken();
    const res = await fetch(`${getApiBase()}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return false;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (downloadFilename) {
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      window.open(url, '_blank');
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  } catch {
    return false;
  }
}

export function AdminPrintInvoiceButton({
  orderId,
  className = '',
  variant = 'secondary',
  label = 'Print Invoice',
}: {
  orderId: string;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'compact';
  label?: string;
}) {
  const [isPrinting, setIsPrinting] = useState(false);
  const [justPrinted, setJustPrinted] = useState(false);

  const handlePrint = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPrinting) return;
    setIsPrinting(true);
    const ok = await openServerPdf(`/api/orders/${encodeURIComponent(orderId)}/invoice?print=1&format=thermal`);
    if (!ok) {
      window.open(`/account/orders/invoice?id=${encodeURIComponent(orderId)}&print=1`, '_blank');
    }
    setIsPrinting(false);
    setJustPrinted(true);
    setTimeout(() => setJustPrinted(false), 2000);
  };

  let baseStyle =
    'inline-flex items-center justify-center gap-1.5 font-mono text-xs font-bold rounded-lg transition-all cursor-pointer';
  if (variant === 'primary') {
    baseStyle += ' bg-[#3B5EFF] hover:bg-[#3B5EFF]/90 text-white px-3.5 py-2';
  } else if (variant === 'outline') {
    baseStyle += ' bg-transparent hover:bg-white/5 text-slate-200 border border-white/20 px-3 py-1.5';
  } else if (variant === 'compact') {
    baseStyle += ' bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 px-2.5 py-1.5 text-[11px]';
  } else {
    baseStyle += ' bg-white/10 hover:bg-white/15 text-white border border-white/15 px-3.5 py-2';
  }

  return (
    <button type="button" onClick={handlePrint} className={`${baseStyle} ${className}`}>
      {isPrinting ? (
        <ArrowsRotateRight className="w-3.5 h-3.5 animate-spin" />
      ) : justPrinted ? (
        <Check className="w-3.5 h-3.5 text-emerald-400" />
      ) : (
        <Printer className="w-3.5 h-3.5" />
      )}
      <span>{justPrinted ? 'Opened ✓' : label}</span>
    </button>
  );
}

export function AdminDownloadInvoiceButton({
  orderId,
  className = '',
  variant = 'outline',
}: {
  orderId: string;
  className?: string;
  variant?: 'outline' | 'compact';
}) {
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.stopPropagation();
        const ok = await openServerPdf(
          `/api/orders/${encodeURIComponent(orderId)}/invoice?format=a4`,
          `invoice-${orderId}.pdf`,
        );
        if (!ok) {
          window.open(`/account/orders/invoice?id=${encodeURIComponent(orderId)}`, '_blank');
        }
      }}
      className={`inline-flex items-center gap-1.5 font-mono font-bold rounded-lg transition-all cursor-pointer border ${
        variant === 'compact'
          ? 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10 px-2.5 py-1.5 text-[11px]'
          : 'bg-transparent hover:bg-white/5 text-slate-200 border-white/20 px-3 py-1.5 text-xs'
      } ${className}`}
    >
      <ArrowDownToLine className="w-3.5 h-3.5" />
      <span>Invoice PDF</span>
    </button>
  );
}

export function AdminShippingLabelButton({
  orderId,
  customerName,
  shippingAddress,
}: {
  orderId: string;
  customerName?: string;
  shippingAddress?: { street?: string; city?: string; state?: string; zip?: string; phone?: string };
}) {
  const handlePrintLabel = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await openServerPdf(`/api/orders/${encodeURIComponent(orderId)}/shipping-label`);
    if (ok) return;

    const w = window.open('', '_blank', 'width=480,height=640');
    if (!w) return;
    w.document.write(`
      <html><head><title>Shipping Label - ${orderId}</title>
      <style>body{font-family:monospace;padding:24px;border:2px solid #000;margin:16px;}h2{margin:0 0 12px;}hr{margin:16px 0;}</style>
      </head><body>
      <h2>FREGORO STUDIOS — SHIPPING LABEL</h2>
      <p><strong>ORDER ID:</strong> ${orderId}</p>
      <hr/>
      <p><strong>SHIP TO:</strong><br/>${customerName || 'Customer'}<br/>${shippingAddress?.street || ''}<br/>${shippingAddress?.city || ''}, ${shippingAddress?.state || ''} ${shippingAddress?.zip || ''}<br/>Phone: ${shippingAddress?.phone || '—'}</p>
      <hr/>
      <p><strong>FROM:</strong><br/>
      Fregoro Studios<br/>
      Plot No: A-134, N.G.G.O Nagar, Selai Village<br/>
      Thiruvallur - 631203, Tamil Nadu, India<br/>
      Phone: +91 86809 91921<br/>
      Email: fregorostudios@gmail.com</p>
      <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  return (
    <button
      type="button"
      onClick={handlePrintLabel}
      className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 px-2.5 py-1.5 cursor-pointer"
    >
      <Printer className="w-3.5 h-3.5" />
      <span>Shipping Label</span>
    </button>
  );
}
