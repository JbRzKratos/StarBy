import { Hono } from 'hono';
import { appConfig } from '../config/env';
import { getOmniwareCredentials } from '../services/omniware';
import { getRazorpayCredentials } from '../services/razorpay';
import { isSupabaseConfigured } from '../services/supabase';
import { isR2Configured } from '../services/r2';
import { getEmailConfigStatus } from '../services/email';

export const healthRouter = new Hono();

healthRouter.get('/', (c) => {
  const omni = getOmniwareCredentials();
  const rzp = getRazorpayCredentials();
  const email = getEmailConfigStatus();
  return c.json({
    ok: true,
    service: 'fregoro-studios-api',
    database: appConfig.databaseUrl ? 'supabase-postgres' : 'pglite',
    supabaseAuth: isSupabaseConfigured(),
    paymentGateway: omni.configured ? 'omniware' : rzp.configured ? 'razorpay' : 'unconfigured',
    omniwareConfigured: omni.configured,
    omniwareMode: omni.mode,
    razorpayMode: rzp.mode,
    resendConfigured: email.hasApiKey,
    r2Configured: isR2Configured(),
    tawktoConfigured: Boolean(appConfig.support.tawktoPropertyId),
    timestamp: new Date().toISOString(),
  });
});
