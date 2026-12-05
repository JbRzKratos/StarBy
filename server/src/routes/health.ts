import { Hono } from 'hono';
import { appConfig } from '../config/env';
import { getRazorpayCredentials } from '../services/razorpay';
import { isSupabaseConfigured } from '../services/supabase';
import { isR2Configured } from '../services/r2';
import { getEmailConfigStatus } from '../services/email';

export const healthRouter = new Hono();

healthRouter.get('/', (c) => {
  const rzp = getRazorpayCredentials();
  const email = getEmailConfigStatus();
  return c.json({
    ok: true,
    service: 'fregoro-studios-api',
    database: appConfig.databaseUrl ? 'supabase-postgres' : 'pglite',
    supabaseAuth: isSupabaseConfigured(),
    paymentGateway: 'razorpay',
    razorpayMode: rzp.mode,
    resendConfigured: email.hasApiKey,
    r2Configured: isR2Configured(),
    tawktoConfigured: Boolean(appConfig.support.tawktoPropertyId),
    timestamp: new Date().toISOString(),
  });
});
