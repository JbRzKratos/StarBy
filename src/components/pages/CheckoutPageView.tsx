'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/lib/stores/cart-store';
import { usePrice } from '@/lib/hooks/usePrice';
import { products } from '@/data/products';
import { createClient } from '@/lib/supabase/client';
import { getRuntimeApiBase, getAuthToken } from '@/lib/api';
import { openRazorpayCheckout } from '@/lib/razorpay-client';
import {
  amountForFreeShipping,
  calculateShippingFee,
  FREE_SHIPPING_THRESHOLD_INR,
} from '@/lib/shipping';

type Step = 'shipping' | 'payment' | 'review';

export default function CheckoutPage() {
  const [step, setStep] = useState<Step>('shipping');
  const [mounted, setMounted] = useState(false);
  const cartItems = useCartStore((s) => s.items);
  const totalPrice = useCartStore((s) => s.items.reduce((sum, i) => sum + i.price * i.quantity, 0));
  const syncPrices = useCartStore((s) => s.syncPrices);
  const { formatPrice } = usePrice();
  // Guard against duplicate order submissions
  const submittingRef = useRef(false);

  const [shippingAddress, setShippingAddress] = useState({
    firstName: '',
    lastName: '',
    email: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    pinCode: '',
    phone: '',
  });

  const [shippingError, setShippingError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [isCouponError, setIsCouponError] = useState(false);

  const steps: Step[] = ['shipping', 'payment', 'review'];
  const discountedSubtotal = Math.max(0, totalPrice - discountAmount);
  const shippingFee = calculateShippingFee(discountedSubtotal, cartItems.length > 0);
  const remainingForFreeShipping = amountForFreeShipping(discountedSubtotal);
  const finalTotal = discountedSubtotal + shippingFee;

  // Pre-fill email from authenticated user session & refresh live prices on mount
  useEffect(() => {
    setMounted(true);
    void syncPrices();
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        setShippingAddress((prev) =>
          prev.email ? prev : { ...prev, email: data.user?.email ?? '' },
        );
      }
    });
  }, [syncPrices]);

  const validateShipping = () => {
    if (!shippingAddress.firstName.trim()) {
      setShippingError('Please enter your first name.');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!shippingAddress.email.trim() || !emailRegex.test(shippingAddress.email)) {
      setShippingError('Please enter a valid email address for your order confirmation.');
      return false;
    }
    if (!shippingAddress.address1.trim()) {
      setShippingError('Please enter your street address.');
      return false;
    }
    if (!shippingAddress.city.trim()) {
      setShippingError('Please enter your city.');
      return false;
    }
    if (!shippingAddress.state.trim()) {
      setShippingError('Please enter your state.');
      return false;
    }
    if (!shippingAddress.pinCode.trim()) {
      setShippingError('Please enter your PIN / Postal code.');
      return false;
    }
    const pinRegex = /^\d{5,10}$/;
    if (!pinRegex.test(shippingAddress.pinCode.trim())) {
      setShippingError('Please enter a valid PIN / Postal code (5-10 digits).');
      return false;
    }
    if (shippingAddress.phone) {
      const cleanDigits = shippingAddress.phone.replace(/[^0-9]/g, '');
      if (cleanDigits.length < 10 || cleanDigits.length > 13) {
        setShippingError('Please enter a valid 10-digit phone number (e.g. 9876543210).');
        return false;
      }
    }
    setShippingError('');
    return true;
  };

  const handleContinueToPayment = () => {
    if (validateShipping()) {
      setStep('payment');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    setCouponMsg('Validating...');
    setIsCouponError(false);
    try {
      const res = await fetch(`${getRuntimeApiBase()}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, subtotal: totalPrice }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedCoupon(couponCode);
        setCouponMsg(data.message);
        setIsCouponError(false);
        if (typeof data.discount === 'number' && totalPrice > 0 && data.discount > 0) {
          setDiscountAmount(data.discount);
        } else if (data.discountType === 'percentage') {
          setDiscountAmount(Math.round(totalPrice * (Number(data.discountValue || 0) / 100)));
        } else {
          setDiscountAmount(Math.round(Number(data.discountValue || 0)));
        }
      } else {
        setCouponMsg(data.message);
        setIsCouponError(true);
        setAppliedCoupon(null);
        setDiscountAmount(0);
      }
    } catch {
      setCouponMsg('Error validating coupon');
      setIsCouponError(true);
    }
  };

  const handlePlaceOrder = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    if (cartItems.length === 0) {
      setCheckoutError('Your cart is empty. Please add items before checking out.');
      submittingRef.current = false;
      return;
    }

    if (!validateShipping()) {
      setStep('shipping');
      submittingRef.current = false;
      return;
    }

    setLoading(true);
    setCheckoutError(null);

    try {
      await syncPrices();
      const latestCartItems = useCartStore.getState().items;
      const fullName =
        `${shippingAddress.firstName} ${shippingAddress.lastName}`.trim() || 'Valued Customer';
      const fullStreet =
        `${shippingAddress.address1} ${shippingAddress.address2}`.trim() ||
        shippingAddress.address1;

      const payload = {
        items: latestCartItems.map((item) => ({
          productId: item.productId,
          productSlug: item.productId,
          productName: item.name,
          name: item.name,
          variantId: item.variantId || 'default',
          variantName: item.variant || item.variantId || 'Standard',
          quantity: item.quantity,
          price: item.price,
          size: item.size || null,
          image: item.image || '',
          imageUrl: item.image || '',
          customization: item.customization || null,
        })),
        address: {
          name: fullName,
          email: shippingAddress.email,
          street: fullStreet,
          city: shippingAddress.city,
          state: shippingAddress.state,
          zip: shippingAddress.pinCode,
          country: 'India',
          phone: shippingAddress.phone || undefined,
        },
        paymentMethod: 'omniware',
        returnUrlBase: typeof window !== 'undefined' ? window.location.origin : undefined,
        couponCode: appliedCoupon || undefined,
      };

      const token = getAuthToken();
      const res = await fetch(`${getRuntimeApiBase()}/api/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      let data: {
        success: boolean;
        message?: string;
        errors?: Record<string, string[]>;
        orderId?: string;
        publicOrderId?: string;
        paymentGateway?: 'cashfree' | 'omniware' | 'razorpay';
        cashfreeOrderId?: string;
        paymentSessionId?: string;
        cashfreeEnvironment?: 'sandbox' | 'production';
        omniware?: {
          actionUrl: string;
          mode?: string;
          fields: Record<string, string>;
        };
        razorpayOrderId?: string;
        razorpayKeyId?: string;
        amount?: number;
        currency?: string;
        customer?: { name?: string; email?: string; contact?: string };
      };

      try {
        data = await res.json();
      } catch {
        setCheckoutError(
          `Server error (${res.status}): Unable to process your request. Please try again.`,
        );
        setLoading(false);
        submittingRef.current = false;
        return;
      }

      if (!res.ok || !data.success) {
        let errStr = data.message || `Checkout failed (HTTP ${res.status})`;
        if (data.errors) {
          const detail = Object.entries(data.errors)
            .map(([k, v]) => `${k}: ${(v as string[]).join(', ')}`)
            .join('\n');
          errStr += `:\n${detail}`;
        }
        setCheckoutError(errStr);
        setLoading(false);
        submittingRef.current = false;
        return;
      }

      const targetOrderId = data.publicOrderId || data.orderId || '';
      if (data.paymentGateway === 'cashfree' && data.paymentSessionId && targetOrderId) {
        const checkoutUrl =
          data.cashfreeEnvironment === 'production'
            ? 'https://api.cashfree.com/pg/view/sessions/checkout'
            : 'https://sandbox.cashfree.com/pg/view/sessions/checkout';

        const form = document.createElement('form');
        form.method = 'POST';
        form.action = checkoutUrl;
        form.target = '_self';
        form.style.display = 'none';
        const sessionInput = document.createElement('input');
        sessionInput.type = 'hidden';
        sessionInput.name = 'payment_session_id';
        sessionInput.value = data.paymentSessionId;
        form.appendChild(sessionInput);
        document.body.appendChild(form);
        form.submit();
        return;
      }

      if (data.omniware?.actionUrl && data.omniware?.fields && targetOrderId) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.omniware.actionUrl;
        form.style.display = 'none';
        for (const [key, value] of Object.entries(data.omniware.fields)) {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = String(value ?? '');
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
        return;
      }

      if (!data.razorpayOrderId || !data.razorpayKeyId || !targetOrderId) {
        setCheckoutError('Payment session could not be initialized. Please try again.');
        setLoading(false);
        submittingRef.current = false;
        return;
      }

      await openRazorpayCheckout({
        key: data.razorpayKeyId,
        amount: data.amount || Math.max(100, Math.round(finalTotal * 100)),
        currency: data.currency || 'INR',
        name: 'Fregoro Studios',
        description: `Order ${targetOrderId}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: data.customer?.name || fullName,
          email: data.customer?.email || shippingAddress.email,
          contact: data.customer?.contact || shippingAddress.phone,
        },
        onSuccess: async (paymentResponse) => {
          try {
            const verifyRes = await fetch(`${getRuntimeApiBase()}/api/verify-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: targetOrderId,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json().catch(() => ({}))) as {
              success?: boolean;
              status?: string;
            };
            const qs = new URLSearchParams({
              order_id: targetOrderId,
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              ...(verifyData.status ? { payment_status: verifyData.status } : {}),
            });
            window.location.href = `/payment/status?${qs.toString()}`;
          } catch {
            window.location.href = `/payment/status?order_id=${encodeURIComponent(targetOrderId)}`;
          }
        },
        onFailed: (reason) => {
          setCheckoutError(reason || 'Payment failed. Your cart is kept intact.');
          setLoading(false);
          submittingRef.current = false;
        },
        onDismiss: () => {
          setLoading(false);
          submittingRef.current = false;
        },
      });
    } catch (err) {
      console.error('Checkout execution error:', err);
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setCheckoutError(`Checkout failed: ${msg}. Please check your connection and try again.`);
      setLoading(false);
      submittingRef.current = false;
    }
  };

  if (mounted && cartItems.length === 0) {
    return (
      <main className="pt-36 md:pt-40 pb-20">
        <div className="section-container max-w-lg mx-auto text-center py-16 px-6 bg-graphite border border-smoke/40 rounded-2xl">
          <div className="w-16 h-16 bg-white/5 border border-smoke/40 rounded-full flex items-center justify-center mx-auto mb-6 text-ash">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <h1 className="font-display text-display-sm font-bold text-bone mb-3">Your Bag is Empty</h1>
          <p className="font-mono text-body-sm text-pearl mb-8">
            Please add items to your cart before proceeding to checkout.
          </p>
          <Link
            href="/products/all"
            className="inline-block px-8 py-3.5 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest font-bold rounded-lg hover:bg-cobalt/90 transition-colors shadow-lg shadow-cobalt/20"
          >
            Explore Catalog →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-36 md:pt-40 pb-20">
      <div className="section-container max-w-4xl">
        <h1 className="font-display text-display-lg font-bold text-bone mb-8">Checkout</h1>

        {/* Step indicator */}
        <div className="flex items-center gap-2 sm:gap-4 mb-8 sm:mb-12">
          {steps.map((s, i) => (
            <button
              key={s}
              onClick={() => {
                if (s === 'shipping') {
                  setStep(s);
                } else if (validateShipping()) {
                  setStep(s);
                }
              }}
              className={`flex items-center gap-2 min-h-[44px] min-w-[44px] p-1.5 rounded-lg transition-colors ${
                step === s ? 'text-cobalt font-bold' : 'text-ash hover:text-pearl'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-full border font-mono text-caption flex items-center justify-center shrink-0 ${
                  step === s ? 'border-cobalt bg-cobalt/10 text-cobalt' : 'border-smoke text-ash'
                }`}
              >
                {i + 1}
              </span>
              <span className="font-mono text-caption uppercase tracking-wider hidden sm:block">
                {s}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form area */}
          <div className="lg:col-span-2">
            {checkoutError && (
              <div className="mb-6 p-4 bg-ember/10 border border-ember/50 rounded-lg flex items-start gap-3">
                <span className="text-ember text-lg leading-none mt-0.5">!</span>
                <div className="flex-1">
                  <p className="font-mono text-caption text-ember whitespace-pre-line">
                    {checkoutError}
                  </p>
                </div>
                <button
                  onClick={() => setCheckoutError(null)}
                  aria-label="Dismiss error"
                  className="text-ember/60 hover:text-ember font-mono text-caption leading-none ml-2"
                >
                  ✕
                </button>
              </div>
            )}
            {step === 'shipping' && (
              <div className="bg-graphite border border-smoke rounded-lg p-4 sm:p-6 md:p-8">
                <h2 className="font-display text-display-sm font-bold text-bone mb-6">
                  Shipping Address
                </h2>

                {shippingError && (
                  <div className="mb-6 p-4 bg-ember/10 border border-ember/40 rounded text-ember font-mono text-caption">
                    {shippingError}
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      placeholder="First name *"
                      aria-label="First name"
                      value={shippingAddress.firstName}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, firstName: e.target.value })
                      }
                      className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                    />
                    <input
                      placeholder="Last name"
                      aria-label="Last name"
                      value={shippingAddress.lastName}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, lastName: e.target.value })
                      }
                      className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                    />
                  </div>
                  <input
                    type="email"
                    placeholder="Email address * (for order confirmation)"
                    aria-label="Email address"
                    autoComplete="email"
                    value={shippingAddress.email}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, email: e.target.value })
                    }
                    className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                  />
                  <input
                    placeholder="Address line 1 *"
                    aria-label="Address line 1"
                    value={shippingAddress.address1}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, address1: e.target.value })
                    }
                    className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                  />
                  <input
                    placeholder="Address line 2 (optional)"
                    aria-label="Address line 2"
                    value={shippingAddress.address2}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, address2: e.target.value })
                    }
                    className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      placeholder="City *"
                      aria-label="City"
                      value={shippingAddress.city}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, city: e.target.value })
                      }
                      className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                    />
                    <input
                      placeholder="State *"
                      aria-label="State"
                      value={shippingAddress.state}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, state: e.target.value })
                      }
                      className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                    />
                    <input
                      placeholder="PIN Code *"
                      aria-label="PIN Code"
                      value={shippingAddress.pinCode}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, pinCode: e.target.value })
                      }
                      className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                    />
                  </div>
                  <input
                    placeholder="Phone number"
                    aria-label="Phone number"
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, phone: e.target.value })
                    }
                    className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-4 py-3 rounded-sm focus:outline-none focus:border-cobalt placeholder:text-ash"
                  />
                  <button
                    onClick={handleContinueToPayment}
                    className="self-end px-8 py-3 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest mt-4 hover:bg-cobalt/90 transition-colors"
                  >
                    Continue to Payment →
                  </button>
                </div>
              </div>
            )}

            {step === 'payment' && (
              <div className="bg-graphite border border-smoke rounded-lg p-4 sm:p-6 md:p-8">
                <h2 className="font-display text-display-sm font-bold text-bone mb-6">
                  Payment Method
                </h2>
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3 p-4 border border-cobalt bg-cobalt/5 rounded-sm">
                    <div className="w-4 h-4 border border-cobalt rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-cobalt rounded-full" />
                    </div>
                    <div>
                      <span className="font-mono text-body-sm text-bone block font-bold">
                        Online Payment (UPI, Credit/Debit Cards, Netbanking, Wallets)
                      </span>
                      <span className="font-mono text-caption text-pearl block mt-0.5">
                        Secured via Cashfree Payments
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 mt-4">
                    <button
                      onClick={() => setStep('shipping')}
                      className="w-full sm:w-auto px-6 py-3 border border-smoke text-pearl font-mono text-caption uppercase tracking-widest hover:border-pearl transition-colors"
                    >
                      ← Back
                    </button>
                    <button
                      onClick={() => setStep('review')}
                      className="w-full sm:w-auto px-8 py-3 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors"
                    >
                      Review Order →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 'review' && (
              <div className="bg-graphite border border-smoke rounded-lg p-4 sm:p-6 md:p-8">
                <h2 className="font-display text-display-sm font-bold text-bone mb-6">
                  Review Order
                </h2>
                <div className="text-pearl text-body-sm mb-6 space-y-4">
                  <p>
                    <strong>Shipping To:</strong> {shippingAddress.firstName}{' '}
                    {shippingAddress.lastName}, {shippingAddress.address1}, {shippingAddress.city},{' '}
                    {shippingAddress.state} {shippingAddress.pinCode}
                  </p>
                  <p>
                    <strong>Payment Method:</strong> Online Payment (Cashfree)
                  </p>
                  <p>
                    <strong>Items ({cartItems.length}):</strong>
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    {cartItems.map((item, i) => {
                      const product = products.find((p) => p.id === item.productId);
                      const variant = product?.variants.find((v) => v.id === item.variantId);
                      const itemName =
                        item.name || product?.name || item.productId.replace(/[-_]/g, ' ');
                      const variantName = item.variant || variant?.name;
                      return (
                        <li key={i} className="font-mono text-caption text-pearl">
                          <span className="capitalize">{itemName}</span>
                          {variantName ? ` — ${variantName}` : ''}
                          {item.size ? ` (${item.size})` : ''} × {item.quantity}
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 mt-4">
                  <button
                    onClick={() => setStep('payment')}
                    disabled={loading}
                    className="w-full sm:w-auto px-6 py-3 border border-smoke text-pearl font-mono text-caption uppercase tracking-widest hover:border-pearl transition-colors disabled:opacity-50"
                  >
                    ← Back
                  </button>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={loading}
                    className="w-full sm:w-auto px-8 py-3 bg-cobalt text-bone font-mono text-caption uppercase tracking-widest hover:bg-cobalt/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading && (
                      <div className="w-4 h-4 border-2 border-bone border-t-transparent rounded-full animate-spin" />
                    )}
                    <span>{loading ? 'Initiating Payment...' : 'Place Order →'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="bg-graphite border border-smoke rounded-lg p-6 h-fit sticky top-24">
            <h2 className="font-display text-body-lg text-bone mb-4">Summary</h2>

            <div className="mb-6 pb-6 border-b border-smoke/30">
              <label className="font-mono text-caption uppercase tracking-widest text-ash block mb-2">
                Discount Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter code"
                  className="bg-charcoal border border-smoke text-bone font-mono text-body-sm px-3 py-2 w-full focus:outline-none focus:border-cobalt"
                />
                <button
                  onClick={handleApplyCoupon}
                  className="bg-smoke/30 hover:bg-smoke/50 text-bone px-4 font-mono text-caption uppercase"
                >
                  Apply
                </button>
              </div>
              {couponMsg && (
                <p
                  className={`mt-2 font-mono text-caption ${isCouponError ? 'text-ember' : 'text-emerald-400'}`}
                >
                  {couponMsg}
                </p>
              )}
            </div>

            <div className="flex justify-between items-center pb-4 border-b border-smoke/30">
              <span className="font-mono text-caption uppercase tracking-widest text-ash">
                Subtotal
              </span>
              <span className="font-mono text-body-sm text-bone">{formatPrice(totalPrice)}</span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between items-center py-4 border-b border-smoke/30">
                <span className="font-mono text-caption uppercase tracking-widest text-emerald-400">
                  Discount
                </span>
                <span className="font-mono text-body-sm text-emerald-400">
                  -{formatPrice(discountAmount)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center py-4 border-b border-smoke/30">
              <span className="font-mono text-caption uppercase tracking-widest text-ash">
                Delivery
              </span>
              {shippingFee > 0 ? (
                <span className="font-mono text-body-sm text-bone">{formatPrice(shippingFee)}</span>
              ) : (
                <span className="font-mono text-body-sm font-bold text-emerald-400">FREE</span>
              )}
            </div>
            {cartItems.length > 0 && (
              <div className="pt-3 pb-1 font-mono text-[11px] leading-relaxed">
                {shippingFee > 0 ? (
                  <span className="text-amber-400">
                    Add {formatPrice(remainingForFreeShipping)} more for FREE delivery (free on{' '}
                    {formatPrice(FREE_SHIPPING_THRESHOLD_INR)}+)
                  </span>
                ) : (
                  <span className="text-emerald-400">
                    ✓ Free delivery unlocked ({formatPrice(FREE_SHIPPING_THRESHOLD_INR)}+)
                  </span>
                )}
              </div>
            )}
            <div className="flex justify-between items-center pt-4">
              <span className="font-mono text-body-md uppercase tracking-widest text-bone">
                Total
              </span>
              <span className="font-mono text-display-sm text-bone">{formatPrice(finalTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
