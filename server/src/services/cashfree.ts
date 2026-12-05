const CASHFREE_API_VERSION = '2025-01-01';

export type CashfreeEnv = 'sandbox' | 'production';

export function getCashfreeEnvironment(): CashfreeEnv {
  const isProdRuntime =
    process.env.NODE_ENV === 'production' ||
    process.env.CASHFREE_FORCE_PRODUCTION === 'true';
  return isProdRuntime &&
    process.env.CASHFREE_ENVIRONMENT?.trim().toLowerCase() === 'production'
    ? 'production'
    : 'sandbox';
}

export function getCashfreeCredentials() {
  const environment = getCashfreeEnvironment();
  const appId =
    environment === 'production'
      ? process.env.CASHFREE_APP_ID?.trim()
      : process.env.CASHFREE_SANDBOX_APP_ID?.trim();
  const secretKey =
    environment === 'production'
      ? process.env.CASHFREE_SECRET_KEY?.trim()
      : process.env.CASHFREE_SANDBOX_SECRET_KEY?.trim();

  const baseUrl =
    environment === 'production'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';

  return {
    configured: Boolean(appId && secretKey),
    appId: appId || '',
    secretKey: secretKey || '',
    environment,
    baseUrl,
  };
}

export interface CashfreeOrderPayload {
  order_id: string;
  order_amount: number;
  order_currency: string;
  customer_details: {
    customer_id: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
  };
  order_meta: {
    return_url: string;
  };
  order_note?: string;
}

export interface CashfreeCreateResult {
  cf_order_id: string;
  order_id: string;
  order_status: string;
  payment_session_id: string;
  environment: CashfreeEnv | 'local_sandbox_sim';
}

export async function createCashfreeOrder(
  payload: CashfreeOrderPayload,
): Promise<CashfreeCreateResult> {
  const creds = getCashfreeCredentials();

  if (!creds.configured) {
    // Clean local sandbox fallback when Cashfree keys are not set in .env
    return {
      cf_order_id: `cf_sim_${Date.now()}`,
      order_id: payload.order_id,
      order_status: 'ACTIVE',
      payment_session_id: `session_sim_${payload.order_id}_${Date.now()}`,
      environment: 'local_sandbox_sim',
    };
  }

  const res = await fetch(`${creds.baseUrl}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': creds.appId,
      'x-client-secret': creds.secretKey,
      'x-api-version': CASHFREE_API_VERSION,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cashfree order creation failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    cf_order_id: string;
    order_id: string;
    order_status: string;
    payment_session_id: string;
  };

  return {
    ...data,
    environment: creds.environment,
  };
}

export async function fetchCashfreeOrderStatus(orderId: string): Promise<{
  order_status: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'TERMINATED';
  cf_payment_id?: string;
}> {
  const creds = getCashfreeCredentials();

  if (!creds.configured) {
    return { order_status: 'PAID', cf_payment_id: `pay_sim_${Date.now()}` };
  }

  const res = await fetch(`${creds.baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    headers: {
      'x-client-id': creds.appId,
      'x-client-secret': creds.secretKey,
      'x-api-version': CASHFREE_API_VERSION,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cashfree verify failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    order_status: 'ACTIVE' | 'PAID' | 'EXPIRED' | 'TERMINATED';
    cf_order_id?: string;
  };

  return {
    order_status: data.order_status,
    cf_payment_id: data.cf_order_id,
  };
}
