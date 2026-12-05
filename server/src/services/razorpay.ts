import crypto from 'node:crypto';
import { appConfig } from '../config/env';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export interface RazorpayCredentials {
  configured: boolean;
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  mode: 'live' | 'test' | 'unconfigured';
}

export function getRazorpayCredentials(): RazorpayCredentials {
  const keyId = appConfig.razorpay.keyId;
  const keySecret = appConfig.razorpay.keySecret;
  const webhookSecret = appConfig.razorpay.webhookSecret;
  const configured = Boolean(keyId && keySecret);
  const mode = !configured
    ? 'unconfigured'
    : keyId.startsWith('rzp_live_')
      ? 'live'
      : 'test';

  return { configured, keyId, keySecret, webhookSecret, mode };
}

function getAuthHeader(creds: RazorpayCredentials): string {
  return `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
}

export interface CreateRazorpayOrderInput {
  amountInInr: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResult {
  id: string;
  amount: number; // paise
  currency: string;
  receipt: string;
  status: string;
  keyId: string;
  mode: 'live' | 'test';
}

export async function createRazorpayOrder(
  input: CreateRazorpayOrderInput,
): Promise<RazorpayOrderResult> {
  const creds = getRazorpayCredentials();
  if (!creds.configured) {
    throw new Error(
      'Razorpay payment gateway is not configured on backend. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server .env.',
    );
  }

  const amountPaise = Math.max(100, Math.round(input.amountInInr * 100));
  const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(creds),
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: input.currency || 'INR',
      receipt: input.receipt.slice(0, 40),
      notes: input.notes || {},
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    id?: string;
    amount?: number;
    currency?: string;
    receipt?: string;
    status?: string;
    error?: { description?: string };
  };

  if (!res.ok || !payload.id) {
    throw new Error(
      payload.error?.description || `Razorpay order creation failed (${res.status})`,
    );
  }

  return {
    id: payload.id,
    amount: payload.amount ?? amountPaise,
    currency: payload.currency || input.currency || 'INR',
    receipt: payload.receipt || input.receipt,
    status: payload.status || 'created',
    keyId: creds.keyId,
    mode: creds.mode === 'live' ? 'live' : 'test',
  };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const creds = getRazorpayCredentials();
  if (!creds.configured) return false;
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto
    .createHmac('sha256', creds.keySecret)
    .update(body)
    .digest('hex');
  const sigBuf = Buffer.from(params.razorpaySignature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string,
): boolean {
  const secret = appConfig.razorpay.webhookSecret;
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function fetchRazorpayOrderStatus(razorpayOrderId: string): Promise<{
  id: string;
  status: 'created' | 'attempted' | 'paid' | string;
  amount_paid: number;
  paymentId?: string;
}> {
  const creds = getRazorpayCredentials();
  if (!creds.configured) {
    return { id: razorpayOrderId, status: 'created', amount_paid: 0 };
  }

  const res = await fetch(`${RAZORPAY_API_BASE}/orders/${encodeURIComponent(razorpayOrderId)}`, {
    headers: { Authorization: getAuthHeader(creds) },
  });
  if (!res.ok) {
    return { id: razorpayOrderId, status: 'attempted', amount_paid: 0 };
  }
  const orderData = (await res.json()) as {
    id: string;
    status: string;
    amount_paid?: number;
  };

  let paymentId: string | undefined;
  if (orderData.status === 'paid') {
    const payRes = await fetch(
      `${RAZORPAY_API_BASE}/orders/${encodeURIComponent(razorpayOrderId)}/payments`,
      { headers: { Authorization: getAuthHeader(creds) } },
    ).catch(() => null);
    if (payRes?.ok) {
      const payData = (await payRes.json().catch(() => ({}))) as {
        items?: Array<{ id: string; status: string }>;
      };
      const captured = payData.items?.find((p) => p.status === 'captured' || p.status === 'authorized');
      paymentId = captured?.id || payData.items?.[0]?.id;
    }
  }

  return {
    id: orderData.id,
    status: orderData.status,
    amount_paid: orderData.amount_paid ?? 0,
    paymentId,
  };
}
