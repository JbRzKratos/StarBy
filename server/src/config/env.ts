import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Loads environment variables from `server/.env` and repository root `.env`
 * without overriding variables already supplied by the process environment.
 */
function loadEnvFile(filePath: string): void {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    if (process.env[key] !== undefined && process.env[key] !== '') continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadEnvFile(resolve(import.meta.dir, '../../.env'));
loadEnvFile(resolve(import.meta.dir, '../../../.env'));

function readEnv(...keys: string[]): string {
  for (const key of keys) {
    const raw = process.env[key];
    if (typeof raw === 'string' && raw.trim()) return raw.trim();
  }
  return '';
}

const DEFAULT_R2_PUBLIC_URL = 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';

export const appConfig = {
  port: Number(readEnv('API_PORT', 'PORT') || '4000'),
  nodeEnv: readEnv('NODE_ENV') || 'development',
  siteUrl: readEnv('SITE_URL', 'PUBLIC_SITE_URL', 'NEXT_PUBLIC_SITE_URL') || 'https://fregorostudios.com',

  databaseUrl: readEnv('DATABASE_URL', 'DIRECT_URL'),

  supabase: {
    url: readEnv('SUPABASE_URL', 'PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL').replace(/\/+$/, ''),
    anonKey: readEnv('SUPABASE_ANON_KEY', 'PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    serviceRoleKey: readEnv('SUPABASE_SERVICE_ROLE_KEY'),
  },

  superAdminEmails: (readEnv('SUPERADMIN_EMAILS') || 'gokul30sep@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),

  superAdminPhones: (readEnv('SUPERADMIN_PHONES') || '9940922440')
    .split(',')
    .map((p) => p.replace(/[^0-9]/g, '').slice(-10))
    .filter((p) => p.length === 10),

  google: {
    clientId: readEnv('GOOGLE_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_ID'),
    clientSecret: readEnv('GOOGLE_CLIENT_SECRET', 'GOOGLE_OAUTH_CLIENT_SECRET'),
  },

  razorpay: {
    keyId: readEnv('RAZORPAY_KEY_ID', 'PUBLIC_RAZORPAY_KEY_ID', 'NEXT_PUBLIC_RAZORPAY_KEY_ID'),
    keySecret: readEnv('RAZORPAY_KEY_SECRET'),
    webhookSecret: readEnv('RAZORPAY_WEBHOOK_SECRET'),
  },

  cashfree: {
    appId: readEnv('CASHFREE_APP_ID'),
    secretKey: readEnv('CASHFREE_SECRET_KEY'),
    environment:
      readEnv('CASHFREE_ENVIRONMENT').toLowerCase() === 'production' ||
      readEnv('CASHFREE_SECRET_KEY').startsWith('cfsk_ma_prod_')
        ? ('production' as const)
        : ('sandbox' as const),
  },

  omniware: {
    apiKey: readEnv('OMNIWARE_API_KEY'),
    salt: readEnv('OMNIWARE_SALT'),
    mode: (readEnv('OMNIWARE_MODE') || 'TEST').toUpperCase() === 'LIVE' ? 'LIVE' : 'TEST',
    paymentRequestUrl:
      readEnv('OMNIWARE_PAYMENT_URL') || 'https://pgbiz.omniware.in/v2/paymentrequest',
    paymentStatusUrl:
      readEnv('OMNIWARE_STATUS_URL') || 'https://pgbiz.omniware.in/v2/paymentstatus',
  },

  r2: {
    accountId: readEnv('R2_ACCOUNT_ID'),
    accessKeyId: readEnv('R2_ACCESS_KEY_ID'),
    secretAccessKey: readEnv('R2_SECRET_ACCESS_KEY'),
    bucketName: readEnv('R2_BUCKET_NAME') || 'fregorostudios',
    endpoint: readEnv('R2_ENDPOINT'),
    publicUrl: (
      readEnv('R2_PUBLIC_URL', 'PUBLIC_R2_PUBLIC_URL', 'NEXT_PUBLIC_R2_PUBLIC_URL') ||
      DEFAULT_R2_PUBLIC_URL
    ).replace(/\/+$/, ''),
  },

  email: {
    resendApiKey: readEnv('RESEND_API_KEY'),
    resendWebhookSecret: readEnv('RESEND_WEBHOOK_SECRET'),
    fromEmail:
      readEnv('FREGORO_FROM_EMAIL', 'EMAIL_FROM') || 'Fregoro Studios <orders@fregorostudios.com>',
    contactEmail:
      readEnv('FREGORO_CONTACT_EMAIL', 'ADMIN_EMAIL') || 'fregorostudios@gmail.com',
    replyToEmail:
      readEnv('FREGORO_REPLY_TO_EMAIL', 'FREGORO_CONTACT_EMAIL', 'ADMIN_EMAIL') ||
      'fregorostudios@gmail.com',
  },

  support: {
    whatsappNumber: (
      readEnv('WHATSAPP_NUMBER', 'FREGORO_WHATSAPP_NUMBER', 'PUBLIC_WHATSAPP_NUMBER', 'NEXT_PUBLIC_WHATSAPP_NUMBER') ||
      '918680991921'
    ).replace(/[^0-9]/g, ''),
    tawktoPropertyId: readEnv('TAWKTO_PROPERTY_ID', 'PUBLIC_TAWKTO_PROPERTY_ID', 'NEXT_PUBLIC_TAWKTO_PROPERTY_ID'),
    tawktoWidgetId:
      readEnv('TAWKTO_WIDGET_ID', 'PUBLIC_TAWKTO_WIDGET_ID', 'NEXT_PUBLIC_TAWKTO_WIDGET_ID') ||
      'default',
  },

  security: {
    invoiceTokenSecret: readEnv('INVOICE_TOKEN_SECRET', 'AUTH_SECRET'),
    cronSecret: readEnv('CRON_SECRET'),
    diagnosticsToken: readEnv('DIAGNOSTICS_TOKEN'),
  },
} as const;
