import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { products, users } from '../db/schema';
import { getR2PublicUrl, isR2Configured, listR2Objects } from '../services/r2';
import { getEmailConfigStatus } from '../services/email';
import { getRazorpayCredentials } from '../services/razorpay';
import { isSupabaseConfigured } from '../services/supabase';
import { appConfig } from '../config/env';
import { getPostgresSql } from '../db';

export const diagnosticsRouter = new Hono();

diagnosticsRouter.get('/', async (c) => {
  const token = process.env.DIAGNOSTICS_TOKEN;
  if (!token) {
    return c.text('Not found', 404);
  }

  const authorization = c.req.header('authorization') || '';
  const provided = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : c.req.header('x-diagnostics-token') || '';
  if (provided !== token) {
    return c.text('Not found', 404);
  }

  const emailConfig = getEmailConfigStatus();
  const rzpConfig = getRazorpayCredentials();
  const envCheck = {
    R2_ACCOUNT_ID: Boolean(appConfig.r2.accountId),
    R2_ACCESS_KEY_ID: Boolean(appConfig.r2.accessKeyId),
    R2_SECRET_ACCESS_KEY: Boolean(appConfig.r2.secretAccessKey),
    R2_BUCKET_NAME: appConfig.r2.bucketName || 'not_set',
    R2_PUBLIC_URL: getR2PublicUrl('').replace(/\/+$/, ''),
    RESEND_API_KEY: emailConfig.hasApiKey,
    EMAIL_FROM: emailConfig.fromEmail,
    SITE_URL: appConfig.siteUrl,
    SUPABASE_AUTH: isSupabaseConfigured(),
    SUPABASE_POSTGRES: Boolean(getPostgresSql()),
    RAZORPAY_CONFIGURED: rzpConfig.configured,
    TAWKTO_CONFIGURED: Boolean(appConfig.support.tawktoPropertyId),
  };

  let dbStatus = 'untested';
  try {
    const [u, p] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(users),
      db.select({ count: sql<number>`count(*)::int` }).from(products),
    ]);
    dbStatus = `connected (users: ${u[0]?.count ?? 0}, products: ${p[0]?.count ?? 0})`;
  } catch (err) {
    dbStatus = `error: ${err instanceof Error ? err.message : String(err)}`;
  }

  let r2Status = 'missing_credentials';
  if (isR2Configured()) {
    try {
      const objs = await listR2Objects();
      r2Status = `connected & authenticated (objects listed: ${objs.length})`;
    } catch (err) {
      r2Status = `error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  let emailStatus = 'missing_credentials';
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/domains', {
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { data?: Array<{ name: string; status: string }> };
        const names = (data.data || []).map((d) => `${d.name} (${d.status})`).join(', ');
        emailStatus = `connected & authenticated (domains: ${names || 'none'})`;
      } else {
        emailStatus = `api_error: HTTP ${res.status}`;
      }
    } catch (err) {
      emailStatus = `error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: envCheck,
    diagnostics: {
      database: dbStatus,
      auth: 'local_pglite_session',
      payments: 'pending_razorpay_migration',
      r2_storage: r2Status,
      email: emailStatus,
    },
  });
});
