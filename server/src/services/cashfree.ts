import crypto from 'node:crypto';
import { appConfig } from '../config/env';

const CASHFREE_API_VERSION = '2025-01-01';

export type CashfreeEnvironment = 'sandbox' | 'production';

export function getCashfreeCredentials() {
  const appId = appConfig.cashfree.appId.trim();
  const secretKey = appConfig.cashfree.secretKey.trim();

  const environment: CashfreeEnvironment = secretKey.startsWith('cfsk_ma_prod_')
    ? 'production'
    : secretKey.startsWith('cfsk_ma_test_')
      ? 'sandbox'
      : appConfig.cashfree.environment;

  const baseUrl =
    environment === 'production'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';

  return {
    configured: Boolean(appId && secretKey),
    appId,
    secretKey,
    environment,
    baseUrl,
  };
}

export interface CashfreeOrderRequest {
  orderId: string;
  orderAmount: number;
  orderCurrency?: string;
  customerDetails: {
    customerId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
  };
  orderMeta?: {
    returnUrl?: string;
    notifyUrl?: string;
    paymentMethods?: string;
  };
  orderNote?: string;
}

export interface CashfreeOrderResponse {
  cf_order_id: string;
  order_id: string;
  entity: string;
  order_currency: string;
  order_amount: number;
  order_status: string;
  payment_session_id: string;
  order_expiry_time: string;
  order_note?: string;
}

export interface CashfreePaymentInfo {
  cf_payment_id: string;
  order_id: string;
  payment_status: string;
  payment_amount: number;
  payment_currency: string;
  payment_method?: Record<string, unknown>;
  payment_time?: string;
  payment_message?: string;
}

function getHeaders(appId: string, secretKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-api-version': CASHFREE_API_VERSION,
    'x-client-id': appId,
    'x-client-secret': secretKey,
  };
}

export async function createCashfreeOrder(
  orderData: CashfreeOrderRequest,
): Promise<CashfreeOrderResponse> {
  const { configured, appId, secretKey, baseUrl, environment } = getCashfreeCredentials();
  if (!configured) {
    throw new Error('Cashfree credentials are not configured on the backend.');
  }

  const cleanPhone = orderData.customerDetails.customerPhone.replace(/[^0-9]/g, '');
  const formattedPhone =
    cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone.padStart(10, '9');

  const payload: Record<string, unknown> = {
    order_id: orderData.orderId,
    order_amount: Number(orderData.orderAmount.toFixed(2)),
    order_currency: orderData.orderCurrency || 'INR',
    customer_details: {
      customer_id: orderData.customerDetails.customerId.replace(/[^a-zA-Z0-9_-]/g, '_'),
      customer_name: orderData.customerDetails.customerName,
      customer_email: orderData.customerDetails.customerEmail,
      customer_phone: formattedPhone,
    },
  };

  if (orderData.orderMeta) {
    payload.order_meta = {
      return_url: orderData.orderMeta.returnUrl,
      notify_url: orderData.orderMeta.notifyUrl,
      ...(orderData.orderMeta.paymentMethods
        ? { payment_methods: orderData.orderMeta.paymentMethods }
        : {}),
    };
  }

  if (orderData.orderNote) {
    payload.order_note = orderData.orderNote;
  }

  const response = await fetch(`${baseUrl}/orders`, {
    method: 'POST',
    headers: getHeaders(appId, secretKey),
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as CashfreeOrderResponse & {
    message?: string;
    code?: string;
  };

  if (!response.ok) {
    console.error('[Cashfree] Order creation error:', {
      status: response.status,
      environment,
      data,
    });
    throw new Error(data.message || `Cashfree API error: ${response.status}`);
  }

  return data;
}

export async function getCashfreeOrderStatus(
  orderId: string,
): Promise<CashfreeOrderResponse | null> {
  const { configured, appId, secretKey, baseUrl } = getCashfreeCredentials();
  if (!configured) return null;

  const response = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers: getHeaders(appId, secretKey),
  });

  if (!response.ok) {
    console.error('[Cashfree] Failed to fetch order status:', response.status);
    return null;
  }

  return (await response.json()) as CashfreeOrderResponse;
}

export async function getCashfreeOrderPayments(orderId: string): Promise<CashfreePaymentInfo[]> {
  const { configured, appId, secretKey, baseUrl } = getCashfreeCredentials();
  if (!configured) return [];

  const response = await fetch(`${baseUrl}/orders/${encodeURIComponent(orderId)}/payments`, {
    method: 'GET',
    headers: getHeaders(appId, secretKey),
  });

  if (!response.ok) {
    console.error('[Cashfree] Failed to fetch order payments:', response.status);
    return [];
  }

  const data = await response.json();
  return Array.isArray(data) ? (data as CashfreePaymentInfo[]) : [];
}

export function verifyCashfreeWebhookSignature(
  rawBody: string,
  signature: string,
  timestamp: string,
): boolean {
  const { secretKey } = getCashfreeCredentials();
  if (!secretKey || !signature || !timestamp) return false;

  try {
    const signedPayload = `${timestamp}${rawBody}`;
    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(signedPayload)
      .digest('base64');

    const a = Buffer.from(expectedSignature);
    const b = Buffer.from(signature);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch (err) {
    console.error('[Cashfree] Webhook signature verification error:', err);
    return false;
  }
}
