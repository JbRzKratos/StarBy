import crypto from 'node:crypto';
import { appConfig } from '../config/env';

export interface OmniwareCredentials {
  configured: boolean;
  apiKey: string;
  salt: string;
  mode: 'TEST' | 'LIVE';
  paymentRequestUrl: string;
  paymentStatusUrl: string;
}

export function getOmniwareCredentials(): OmniwareCredentials {
  const { apiKey, salt, mode, paymentRequestUrl, paymentStatusUrl } = appConfig.omniware;
  return {
    configured: Boolean(apiKey && salt),
    apiKey,
    salt,
    mode,
    paymentRequestUrl,
    paymentStatusUrl,
  };
}

/**
 * Generates an Omniware v2 Sorted-Pipe SHA-512 uppercase signature.
 * Starts with `salt`, then appends `|value` for every non-empty field
 * sorted alphabetically by key (excluding `hash`).
 */
export function generateOmniwareHash(
  parameters: Record<string, string | number | undefined | null>,
  salt: string,
): string {
  const sortedKeys = Object.keys(parameters)
    .filter((key) => key !== 'hash')
    .sort();

  let hashData = salt;
  for (const key of sortedKeys) {
    const raw = parameters[key];
    if (raw === undefined || raw === null) continue;
    const value = String(raw);
    if (value.length > 0) {
      hashData += `|${value}`;
    }
  }

  return crypto.createHash('sha512').update(hashData, 'utf8').digest('hex').toUpperCase();
}

export function verifyOmniwareResponseHash(
  parameters: Record<string, string | number | undefined | null>,
  saltOverride?: string,
): boolean {
  const creds = getOmniwareCredentials();
  const salt = saltOverride || creds.salt;
  const receivedHash = String(parameters.hash || '').trim().toUpperCase();
  if (!salt || !receivedHash) return false;

  const expectedHash = generateOmniwareHash(parameters, salt);
  const a = Buffer.from(receivedHash, 'utf8');
  const b = Buffer.from(expectedHash, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface CreateOmniwarePaymentInput {
  orderId: string;
  amountInInr: number;
  currency?: string;
  description: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine1: string;
  city: string;
  state: string;
  zipCode: string;
  country?: string;
  returnUrl: string;
}

export interface OmniwarePaymentSession {
  actionUrl: string;
  mode: 'TEST' | 'LIVE';
  fields: Record<string, string>;
}

export function buildOmniwarePaymentRequest(
  input: CreateOmniwarePaymentInput,
): OmniwarePaymentSession {
  const creds = getOmniwareCredentials();
  if (!creds.configured) {
    throw new Error(
      'Omniware payment gateway is not configured on backend. Set OMNIWARE_API_KEY and OMNIWARE_SALT.',
    );
  }

  const cleanPhone = input.customerPhone.replace(/[^0-9]/g, '').slice(-10) || '9999999999';
  const fields: Record<string, string> = {
    api_key: creds.apiKey,
    order_id: input.orderId.slice(0, 30),
    mode: creds.mode,
    amount: Math.max(1, input.amountInInr).toFixed(2),
    currency: input.currency || 'INR',
    description: input.description.slice(0, 120),
    name: input.customerName.slice(0, 100) || 'Customer',
    email: input.customerEmail.slice(0, 120),
    phone: cleanPhone,
    address_line_1: input.addressLine1.slice(0, 200) || 'India',
    city: input.city.slice(0, 60) || 'Chennai',
    state: input.state.slice(0, 60) || 'Tamil Nadu',
    zip_code: input.zipCode.slice(0, 12) || '600001',
    country: input.country || 'IND',
    return_url: input.returnUrl,
  };

  fields.hash = generateOmniwareHash(fields, creds.salt);

  return {
    actionUrl: creds.paymentRequestUrl,
    mode: creds.mode,
    fields,
  };
}

export async function fetchOmniwarePaymentStatus(orderId: string): Promise<{
  status: 'paid' | 'failed' | 'pending';
  transactionId: string | null;
  responseMessage?: string;
}> {
  const creds = getOmniwareCredentials();
  if (!creds.configured) {
    return { status: 'pending', transactionId: null };
  }

  const params: Record<string, string> = {
    api_key: creds.apiKey,
    order_id: orderId,
  };
  params.hash = generateOmniwareHash(params, creds.salt);

  const formBody = new URLSearchParams(params).toString();
  const res = await fetch(creds.paymentStatusUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody,
  });

  if (!res.ok) {
    return { status: 'pending', transactionId: null };
  }

  const json = (await res.json().catch(() => null)) as
    | {
        data?: Array<{
          response_code?: string | number;
          response_message?: string;
          transaction_id?: string;
          order_id?: string;
        }>;
        response_code?: string | number;
        response_message?: string;
        transaction_id?: string;
      }
    | null;

  const tx = Array.isArray(json?.data) ? json.data[0] : json;
  if (!tx || tx.response_code === undefined || tx.response_code === null) {
    return { status: 'pending', transactionId: null };
  }

  const code = String(tx.response_code).trim();
  const txId = tx.transaction_id ? String(tx.transaction_id) : null;
  if (code === '0') {
    return { status: 'paid', transactionId: txId, responseMessage: tx.response_message };
  }
  return { status: 'failed', transactionId: txId, responseMessage: tx.response_message };
}
