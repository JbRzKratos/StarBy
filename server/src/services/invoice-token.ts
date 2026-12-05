import { createHmac, timingSafeEqual } from 'node:crypto';

function getSecret(): string {
  return (
    process.env.INVOICE_TOKEN_SECRET ||
    process.env.AUTH_SECRET ||
    'starby-invoice-token-development-secret'
  );
}

export function createInvoiceToken(orderId: string, email: string): string {
  const normalizedEmail = email.trim().toLowerCase();
  return createHmac('sha256', getSecret())
    .update(`${orderId}:${normalizedEmail}`)
    .digest('hex');
}

export function verifyInvoiceToken(
  orderId: string,
  email: string,
  token: string | null | undefined,
): boolean {
  if (!token || !email) return false;
  const expected = createInvoiceToken(orderId, email);
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
