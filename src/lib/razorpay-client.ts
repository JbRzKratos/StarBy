import type { RazorpayCheckoutOptions, RazorpaySuccessPayload } from '@/types/razorpay';

const RAZORPAY_CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout(
  options: Omit<RazorpayCheckoutOptions, 'handler' | 'modal'> & {
    onSuccess: (payload: RazorpaySuccessPayload) => void | Promise<void>;
    onDismiss?: () => void;
    onFailed?: (reason: string) => void;
  },
): Promise<void> {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error('Unable to load Razorpay payment gateway. Check your internet connection.');
  }

  const rzp = new window.Razorpay({
    key: options.key,
    amount: options.amount,
    currency: options.currency,
    name: options.name,
    description: options.description,
    order_id: options.order_id,
    prefill: options.prefill,
    theme: options.theme || { color: '#0057FF' },
    handler: options.onSuccess,
    modal: {
      ondismiss: options.onDismiss,
    },
  });

  if (options.onFailed) {
    rzp.on('payment.failed', (resp: unknown) => {
      const errObj = (resp as { error?: { description?: string } } | null)?.error;
      options.onFailed?.(errObj?.description || 'Payment failed. Please try again.');
    });
  }

  rzp.open();
}
