import { Hono } from 'hono';
import { appConfig } from '../config/env';
import { getPostgresSql, resetPostgresSql } from '../db';
import { getCashfreeCredentials } from '../services/cashfree';
import { getOmniwareCredentials } from '../services/omniware';
import { getRazorpayCredentials } from '../services/razorpay';

export const publicConfigRouter = new Hono();

const PUBLIC_CONFIG_CACHE_TTL_MS = 120_000;
let cachedPublicConfig: { expiresAt: number; payload: Record<string, unknown> } | null = null;

export function invalidatePublicConfigCache(): void {
  cachedPublicConfig = null;
}

/**
 * Exposes non-secret storefront configuration resolved entirely on the backend
 * so the Astro site and Admin SPA only require the backend API URL.
 */
publicConfigRouter.get('/public', async (c) => {
  const bypass = Boolean(c.req.query('_t') || c.req.header('authorization'));
  const now = Date.now();
  if (!bypass && cachedPublicConfig && cachedPublicConfig.expiresAt > now) {
    c.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return c.json(cachedPublicConfig.payload);
  }
  const cf = getCashfreeCredentials();
  const omni = getOmniwareCredentials();
  const rzp = getRazorpayCredentials();
  let storeName = 'Fregoro Studios';
  let contactEmail = appConfig.email.contactEmail;

  const sql = getPostgresSql();
  if (sql) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const q = sql`
        SELECT "storeName", "contactEmail"
        FROM public."StoreSettings"
        WHERE id = 'singleton'
        LIMIT 1
      `;
      const t = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          resetPostgresSql();
          reject(new Error('StoreSettings read timed out'));
        }, 2500);
      });
      const rows = await Promise.race([q, t]);
      if (rows[0]) {
        if (typeof rows[0].storeName === 'string' && rows[0].storeName.trim()) {
          storeName = rows[0].storeName.trim();
        }
        if (typeof rows[0].contactEmail === 'string' && rows[0].contactEmail.trim()) {
          contactEmail = rows[0].contactEmail.trim();
        }
      }
    } catch {
      resetPostgresSql();
      // Fallback safely to env defaults when DB is offline
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const payload = {
    ok: true,
    siteUrl: appConfig.siteUrl,
    r2PublicUrl: appConfig.r2.publicUrl,
    whatsappNumber: appConfig.support.whatsappNumber,
    tawktoPropertyId: appConfig.support.tawktoPropertyId,
    tawktoWidgetId: appConfig.support.tawktoWidgetId,
    paymentGateway: cf.configured
      ? 'cashfree'
      : omni.configured
        ? 'omniware'
        : rzp.configured
          ? 'razorpay'
          : 'unconfigured',
    cashfreeConfigured: cf.configured,
    cashfreeEnvironment: cf.environment,
    omniwareConfigured: omni.configured,
    omniwareMode: omni.mode,
    razorpayKeyId: rzp.configured ? rzp.keyId : '',
    razorpayConfigured: rzp.configured,
    googleAuthEnabled: Boolean(appConfig.google.clientId && appConfig.google.clientSecret),
    storeName,
    contactEmail,
  };
  cachedPublicConfig = { expiresAt: Date.now() + PUBLIC_CONFIG_CACHE_TTL_MS, payload };
  c.header(
    'Cache-Control',
    bypass ? 'no-store, max-age=0' : 'public, max-age=60, stale-while-revalidate=300',
  );
  return c.json(payload);
});
