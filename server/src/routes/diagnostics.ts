import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { products, users } from '../db/schema';
import { isR2Configured, listR2Objects } from '../services/r2';
import { getEmailConfigStatus } from '../services/email';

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
  const envCheck = {
    R2_ACCOUNT_ID: Boolean(process.env.R2_ACCOUNT_ID),
    R2_ACCESS_KEY_ID: Boolean(process.env.R2_ACCESS_KEY_ID),
    R2_SECRET_ACCESS_KEY: Boolean(process.env.R2_SECRET_ACCESS_KEY),
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME || 'not_set',
    PUBLIC_R2_PUBLIC_URL:
      process.env.PUBLIC_R2_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL || 'not_set',
    RESEND_API_KEY: emailConfig.hasApiKey,
    EMAIL_FROM: emailConfig.fromEmail,
    PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'not_set',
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
