import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, getPostgresSql } from '../db';
import {
  emailEvents,
  bulkOrderRequests,
  bulkOrderArtworks,
  contactSubmissions,
  orderItems,
} from '../db/schema';
import { BUSINESS_DETAILS } from './business-details';
import { createInvoiceToken } from './invoice-token';

export const BUSINESS_NAME = BUSINESS_DETAILS.name;
export const BUSINESS_EMAIL =
  process.env.FREGORO_CONTACT_EMAIL || process.env.ADMIN_EMAIL || BUSINESS_DETAILS.email;
export const BUSINESS_FULL_ADDRESS = `${BUSINESS_DETAILS.addressLine1}, ${BUSINESS_DETAILS.addressLine2}`;

export function getEmailBaseUrl(): string {
  const url = process.env.PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL;
  if (url && !url.includes('localhost')) return url.replace(/\/+$/, '');
  return 'https://fregorostudios.com';
}

export function getSenderEmail(): string {
  return (
    process.env.FREGORO_FROM_EMAIL ||
    process.env.EMAIL_FROM ||
    `${BUSINESS_NAME} <hello@fregorostudios.com>`
  );
}

export function getAdminContactEmail(): string {
  return process.env.FREGORO_CONTACT_EMAIL || process.env.ADMIN_EMAIL || BUSINESS_EMAIL;
}

export function getEmailWhatsappLink(message: string): string {
  const raw =
    process.env.FREGORO_WHATSAPP_NUMBER ||
    process.env.PUBLIC_WHATSAPP_NUMBER ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    '918680991921';
  return `https://wa.me/${raw.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message.trim())}`;
}

export function escapeEmailHtml(str?: string | number | null): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function sanitizeEmailSubject(subject: string): string {
  return subject.replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function getEmailConfigStatus() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const fromEmail = getSenderEmail();
  const adminEmail = getAdminContactEmail();
  return {
    hasApiKey: Boolean(apiKey && apiKey.startsWith('re_')),
    fromEmail,
    adminEmail,
    isSandboxDomain: fromEmail.includes('resend.dev'),
  };
}

function renderEmailShell({
  title,
  subtitle,
  badgeText,
  contentHtml,
}: {
  title: string;
  subtitle?: string;
  badgeText?: string;
  contentHtml: string;
}): string {
  const baseUrl = getEmailBaseUrl();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeEmailHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#090A10;color:#F5F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.6;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#090A10;min-height:100vh;">
    <tr>
      <td align="center" style="padding:24px 12px 48px 12px;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#11131B;border:1px solid rgba(245,241,234,0.12);border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:36px 28px 24px 28px;text-align:center;background:#11131B;border-bottom:1px solid rgba(245,241,234,0.08);">
              <div style="letter-spacing:4px;font-size:11px;text-transform:uppercase;color:#E5C287;font-weight:700;margin-bottom:8px;">✦ F R E G O R O &nbsp; S T U D I O S ✦</div>
              ${
                badgeText
                  ? `<div style="margin-bottom:10px;"><span style="display:inline-block;background-color:rgba(229,194,135,0.12);border:1px solid rgba(229,194,135,0.35);color:#E5C287;font-size:11px;font-weight:700;padding:4px 12px;border-radius:100px;text-transform:uppercase;letter-spacing:1px;">${escapeEmailHtml(badgeText)}</span></div>`
                  : ''
              }
              <h1 style="margin:0 0 6px 0;font-size:24px;font-weight:800;color:#F5F1EA;">${escapeEmailHtml(title)}</h1>
              ${subtitle ? `<p style="margin:0;font-size:13px;color:#9E9EA7;">${escapeEmailHtml(subtitle)}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">${contentHtml}</td>
          </tr>
          <tr>
            <td style="padding:24px;text-align:center;background-color:#0E0F16;border-top:1px solid rgba(245,241,234,0.08);font-size:12px;color:#6E6E78;">
              <p style="margin:0 0 6px 0;color:#9E9EA7;">${escapeEmailHtml(BUSINESS_NAME)} · ${escapeEmailHtml(BUSINESS_FULL_ADDRESS)}</p>
              <p style="margin:0;"><a href="${escapeEmailHtml(baseUrl)}" style="color:#E5C287;text-decoration:none;">fregorostudios.com</a> · <a href="mailto:${escapeEmailHtml(BUSINESS_EMAIL)}" style="color:#E5C287;text-decoration:none;">${escapeEmailHtml(BUSINESS_EMAIL)}</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface EmailSendResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export async function sendTransactionalEmail({
  type,
  recipient,
  subject,
  html,
  text,
  replyTo,
  requestId,
  pgRequestId,
  submissionId,
  orderId,
  payload,
}: {
  type: string;
  recipient: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  requestId?: number;
  pgRequestId?: string;
  submissionId?: number;
  orderId?: number;
  payload?: Record<string, unknown>;
}): Promise<EmailSendResult> {
  const cleanSubject = sanitizeEmailSubject(subject);
  const fromAddress = getSenderEmail();

  let eventId: number | null = null;
  let pgEventId: string | null = null;
  try {
    const [inserted] = await db
      .insert(emailEvents)
      .values({
        type,
        recipient,
        subject: cleanSubject,
        status: 'pending',
        requestId: requestId ?? null,
        submissionId: submissionId ?? null,
        orderId: orderId ?? null,
        payload: payload ?? null,
      })
      .returning({ id: emailEvents.id });
    eventId = inserted?.id ?? null;
  } catch (err) {
    console.warn('[EmailService] Failed inserting pending email_event:', err);
  }

  const sql = getPostgresSql();
  if (sql && pgRequestId) {
    try {
      const id = `ee_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      await sql`
        INSERT INTO public."EmailEvent" (id, "requestId", type, recipient, subject, status, payload, "createdAt", "updatedAt")
        VALUES (${id}, ${pgRequestId}, ${type}, ${recipient}, ${cleanSubject}, 'pending', ${payload ? sql`${JSON.stringify(payload)}::jsonb` : null}, NOW(), NOW())
      `;
      pgEventId = id;
    } catch (err) {
      console.warn('[EmailService] Failed inserting Postgres EmailEvent:', err);
    }
  }

  const syncPgEvent = async (status: string, providerMessageId: string | null, errText: string | null) => {
    if (!sql || !pgEventId) return;
    await sql`
      UPDATE public."EmailEvent"
      SET status = ${status},
          "providerMessageId" = ${providerMessageId},
          error = ${errText},
          "updatedAt" = NOW()
      WHERE id = ${pgEventId}
    `.catch(() => {});
  };

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || !apiKey.startsWith('re_')) {
    const errorMsg = 'RESEND_API_KEY missing or invalid; recorded in email_events only.';
    if (eventId) {
      await db
        .update(emailEvents)
        .set({ status: 'failed', error: errorMsg, updatedAt: new Date() })
        .where(eq(emailEvents.id, eventId))
        .catch(() => {});
    }
    await syncPgEvent('failed', null, errorMsg);
    return { success: false, error: errorMsg };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [recipient],
        reply_to: replyTo || BUSINESS_EMAIL,
        subject: cleanSubject,
        html,
        ...(text ? { text } : {}),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (!res.ok) {
      const errMsg = data?.message || `Resend HTTP ${res.status}`;
      if (eventId) {
        await db
          .update(emailEvents)
          .set({ status: 'failed', error: errMsg, updatedAt: new Date() })
          .where(eq(emailEvents.id, eventId))
          .catch(() => {});
      }
      await syncPgEvent('failed', null, errMsg);
      return { success: false, error: errMsg };
    }

    if (eventId) {
      await db
        .update(emailEvents)
        .set({
          status: 'sent',
          providerMessageId: data.id || null,
          error: null,
          updatedAt: new Date(),
        })
        .where(eq(emailEvents.id, eventId))
        .catch(() => {});
    }
    await syncPgEvent('sent', data.id || null, null);
    return { success: true, providerMessageId: data.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error sending email';
    if (eventId) {
      await db
        .update(emailEvents)
        .set({ status: 'failed', error: msg, updatedAt: new Date() })
        .where(eq(emailEvents.id, eventId))
        .catch(() => {});
    }
    await syncPgEvent('failed', null, msg);
    return { success: false, error: msg };
  }
}

export async function sendContactEmails(data: {
  id: number;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject: string;
  message: string;
}) {
  const adminRecipient = getAdminContactEmail();

  const adminHtml = renderEmailShell({
    title: 'New Studio Enquiry',
    subtitle: data.subject,
    badgeText: `Enquiry #${data.id}`,
    contentHtml: `
      <p style="margin:0 0 14px 0;color:#C7C7CC;"><strong>From:</strong> ${escapeEmailHtml(data.name)} (&lt;${escapeEmailHtml(data.email)}&gt;)</p>
      ${data.phone ? `<p style="margin:0 0 8px 0;color:#C7C7CC;"><strong>Phone:</strong> ${escapeEmailHtml(data.phone)}</p>` : ''}
      ${data.company ? `<p style="margin:0 0 8px 0;color:#C7C7CC;"><strong>Company:</strong> ${escapeEmailHtml(data.company)}</p>` : ''}
      <div style="margin-top:16px;padding:16px;background:#171924;border-radius:10px;border:1px solid rgba(245,241,234,0.08);white-space:pre-wrap;color:#F5F1EA;">${escapeEmailHtml(data.message)}</div>
    `,
  });

  const adminRes = await sendTransactionalEmail({
    type: 'contact_admin',
    recipient: adminRecipient,
    subject: `[Contact] ${data.subject} — ${data.name}`,
    html: adminHtml,
    replyTo: data.email,
    submissionId: data.id,
  });

  const customerHtml = renderEmailShell({
    title: 'Message Received',
    subtitle: 'We typically respond within 24 hours',
    badgeText: `Ref #${data.id}`,
    contentHtml: `
      <p style="margin:0 0 14px 0;">Hello <strong>${escapeEmailHtml(data.name)}</strong>,</p>
      <p style="margin:0 0 18px 0;color:#C7C7CC;">Thank you for contacting Fregoro Studios. Our team has received your enquiry regarding <strong>${escapeEmailHtml(data.subject)}</strong> and will reply shortly.</p>
      <div style="text-align:center;margin-top:22px;">
        <a href="${escapeEmailHtml(getEmailWhatsappLink(`Hi Fregoro, following up on my enquiry (#${data.id})`))}" style="display:inline-block;background:#25D366;color:#000;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;">Chat on WhatsApp</a>
      </div>
    `,
  });

  const customerRes = await sendTransactionalEmail({
    type: 'contact_customer',
    recipient: data.email,
    subject: `We received your message — Fregoro Studios`,
    html: customerHtml,
    replyTo: adminRecipient,
    submissionId: data.id,
  });

  await db
    .update(contactSubmissions)
    .set({
      adminEmailSent: adminRes.success,
      customerEmailSent: customerRes.success,
      emailStatus: adminRes.success || customerRes.success ? 'sent' : 'failed',
      emailError: adminRes.error || customerRes.error || null,
      updatedAt: new Date(),
    })
    .where(eq(contactSubmissions.id, data.id))
    .catch(() => {});

  return { adminSent: adminRes.success, customerSent: customerRes.success, error: adminRes.error || customerRes.error };
}

export async function sendBulkOrderEmails(data: {
  id: number | string;
  pgRequestId?: string;
  requestCode: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  organization?: string;
  eventType?: string;
  totalQuantity?: number;
  notes?: string;
  artworksCount?: number;
}) {
  const adminRecipient = getAdminContactEmail();
  const viewUrl = `${getEmailBaseUrl()}/bulk-orders/request?id=${encodeURIComponent(data.requestCode)}`;
  const adminUrl = `${getEmailBaseUrl()}/admin/bulk-orders/${encodeURIComponent(data.pgRequestId || data.requestCode || String(data.id))}`;
  const numericReqId = typeof data.id === 'number' && Number.isFinite(data.id) ? data.id : undefined;

  const adminHtml = renderEmailShell({
    title: 'New Bulk Order Request',
    subtitle: `${data.totalQuantity || 0} pieces · ${data.eventType || 'Custom'}`,
    badgeText: data.requestCode,
    contentHtml: `
      <p style="margin:0 0 8px 0;"><strong>Customer:</strong> ${escapeEmailHtml(data.contactName)} (${escapeEmailHtml(data.contactEmail)})</p>
      <p style="margin:0 0 8px 0;"><strong>Phone:</strong> ${escapeEmailHtml(data.contactPhone)}</p>
      ${data.organization ? `<p style="margin:0 0 8px 0;"><strong>Organization:</strong> ${escapeEmailHtml(data.organization)}</p>` : ''}
      <p style="margin:0 0 16px 0;"><strong>Quantity:</strong> ${data.totalQuantity || 0} pcs · <strong>Artworks:</strong> ${data.artworksCount || 0}</p>
      ${data.notes ? `<div style="padding:14px;background:#171924;border-radius:8px;margin-bottom:18px;color:#C7C7CC;">${escapeEmailHtml(data.notes)}</div>` : ''}
      <div style="text-align:center;"><a href="${escapeEmailHtml(adminUrl)}" style="display:inline-block;background:#3B5EFF;color:#fff;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;">Open in Admin Panel →</a></div>
    `,
  });

  const adminRes = await sendTransactionalEmail({
    type: 'bulk_admin',
    recipient: adminRecipient,
    subject: `Bulk Order ${data.requestCode} — ${data.contactName} (${data.totalQuantity || 0} pcs)`,
    html: adminHtml,
    replyTo: data.contactEmail,
    requestId: numericReqId,
    pgRequestId: data.pgRequestId,
  });

  const customerHtml = renderEmailShell({
    title: 'Bulk Order Request Received',
    subtitle: 'Custom Apparel & Production Queue',
    badgeText: data.requestCode,
    contentHtml: `
      <p style="margin:0 0 14px 0;">Thanks, <strong>${escapeEmailHtml(data.contactName)}</strong>. We have logged your custom bulk order request.</p>
      <p style="margin:0 0 18px 0;color:#C7C7CC;">Our production specialist will verify your garment selection, print placements, and sizing matrix, and publish your itemized quote within 24 hours.</p>
      <div style="text-align:center;">
        <a href="${escapeEmailHtml(viewUrl)}" style="display:inline-block;background:#ED9518;color:#000;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;">View Request &amp; Quote Status →</a>
      </div>
    `,
  });

  const customerRes = await sendTransactionalEmail({
    type: 'bulk_customer',
    recipient: data.contactEmail,
    subject: `Bulk Order Request Received — Fregoro Studios #${data.requestCode}`,
    html: customerHtml,
    replyTo: adminRecipient,
    requestId: numericReqId,
    pgRequestId: data.pgRequestId,
  });

  if (numericReqId) {
    await db
      .update(bulkOrderRequests)
      .set({
        adminEmailSent: adminRes.success,
        customerEmailSent: customerRes.success,
        updatedAt: new Date(),
      })
      .where(eq(bulkOrderRequests.id, numericReqId))
      .catch(() => {});
  }

  return { adminSent: adminRes.success, customerSent: customerRes.success, error: adminRes.error || customerRes.error };
}

export async function sendBulkQuoteReadyEmail(data: {
  pgRequestId?: string;
  requestCode: string;
  contactName: string;
  contactEmail: string;
  version: number;
  total: number;
  notes?: string;
}) {
  const adminRecipient = getAdminContactEmail();
  const viewUrl = `${getEmailBaseUrl()}/bulk-orders/request?id=${encodeURIComponent(data.requestCode)}`;
  const html = renderEmailShell({
    title: `Official Quote Ready (v${data.version})`,
    subtitle: `Bulk Order ${data.requestCode}`,
    badgeText: `₹${Number(data.total || 0).toLocaleString('en-IN')}`,
    contentHtml: `
      <p style="margin:0 0 12px 0;">Hello <strong>${escapeEmailHtml(data.contactName)}</strong>,</p>
      <p style="margin:0 0 14px 0;color:#C7C7CC;">Your official custom bulk quotation <strong>v${data.version}</strong> for request <strong>${escapeEmailHtml(data.requestCode)}</strong> is ready for review.</p>
      <div style="padding:16px;background:#171924;border:1px solid rgba(59,94,255,0.35);border-radius:10px;margin-bottom:18px;">
        <div style="font-size:12px;color:#9EA4B8;text-transform:uppercase;letter-spacing:0.12em;">Quoted Total</div>
        <div style="font-size:26px;font-weight:800;color:#F5F1EA;margin-top:4px;">₹${Number(data.total || 0).toLocaleString('en-IN')}</div>
        ${data.notes ? `<p style="margin:10px 0 0 0;font-size:13px;color:#C7C7CC;">${escapeEmailHtml(data.notes)}</p>` : ''}
      </div>
      <div style="text-align:center;">
        <a href="${escapeEmailHtml(viewUrl)}" style="display:inline-block;background:#3B5EFF;color:#fff;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;">Review &amp; Accept Quote →</a>
      </div>
    `,
  });

  return sendTransactionalEmail({
    type: 'bulk_quote',
    recipient: data.contactEmail,
    subject: `Quote v${data.version} Ready — Fregoro Studios #${data.requestCode} (₹${Number(data.total || 0).toLocaleString('en-IN')})`,
    html,
    replyTo: adminRecipient,
    pgRequestId: data.pgRequestId,
  });
}

export async function sendWelcomeMemberEmail(toEmail: string, fullName?: string) {
  const html = renderEmailShell({
    title: 'Welcome to Fregoro Studios',
    subtitle: 'Your bespoke creative studio account is live',
    contentHtml: `
      <p style="margin:0 0 14px 0;">Hello <strong>${escapeEmailHtml(fullName || 'Creator')}</strong>,</p>
      <p style="margin:0 0 18px 0;color:#C7C7CC;">Welcome to Fregoro Studios. You can now save 3D garment customizations, wall gallery layouts, and print-ready editorial magazines directly to your studio account.</p>
      <div style="text-align:center;">
        <a href="${escapeEmailHtml(getEmailBaseUrl())}/studio" style="display:inline-block;background:#ED9518;color:#000;font-weight:700;padding:12px 28px;border-radius:8px;text-decoration:none;">Enter the Studio →</a>
      </div>
    `,
  });

  return sendTransactionalEmail({
    type: 'welcome_member',
    recipient: toEmail,
    subject: 'Welcome to Fregoro Studios',
    html,
  });
}

export async function sendPasswordResetEmail(toEmail: string, resetLink: string, fullName?: string) {
  const html = renderEmailShell({
    title: 'Password Reset Request',
    subtitle: 'ACCOUNT SECURITY & CREDENTIALS',
    contentHtml: `
      <p style="margin:0 0 14px 0;">Hello <strong>${escapeEmailHtml(fullName || 'Member')}</strong>,</p>
      <p style="margin:0 0 20px 0;color:#C7C7CC;">Click below to set a new password for your Fregoro Studios account (<strong>${escapeEmailHtml(toEmail)}</strong>). This link expires in 60 minutes.</p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${escapeEmailHtml(resetLink)}" style="display:inline-block;background:#ED9518;color:#000;font-weight:700;padding:14px 32px;border-radius:8px;text-decoration:none;text-transform:uppercase;">Set New Password →</a>
      </div>
    `,
  });

  return sendTransactionalEmail({
    type: 'password_reset',
    recipient: toEmail,
    subject: 'Reset Your Fregoro Studios Password',
    html,
  });
}

export async function sendOrderStatusUpdateEmail({
  orderId,
  publicOrderId,
  recipientEmail,
  customerName,
  status,
  trackingNumber,
  carrier,
}: {
  orderId: number;
  publicOrderId: string;
  recipientEmail: string;
  customerName: string;
  status: string;
  trackingNumber?: string | null;
  carrier?: string | null;
}) {
  const trackUrl = `${getEmailBaseUrl()}/track?orderId=${encodeURIComponent(publicOrderId)}`;
  const token = createInvoiceToken(publicOrderId, recipientEmail);
  const invoiceUrl = `${getEmailBaseUrl()}/api/orders/${encodeURIComponent(publicOrderId)}/invoice?email=${encodeURIComponent(recipientEmail)}&token=${encodeURIComponent(token)}`;

  const html = renderEmailShell({
    title: `Order Update: ${status.toUpperCase()}`,
    subtitle: `Order #${publicOrderId}`,
    badgeText: status,
    contentHtml: `
      <p style="margin:0 0 14px 0;">Hello <strong>${escapeEmailHtml(customerName)}</strong>,</p>
      <p style="margin:0 0 16px 0;color:#C7C7CC;">Your Fregoro Studios order <strong>${escapeEmailHtml(publicOrderId)}</strong> has moved to <strong>${escapeEmailHtml(status)}</strong>.</p>
      ${trackingNumber ? `<p style="margin:0 0 16px 0;color:#E5C287;"><strong>Tracking (${escapeEmailHtml(carrier || 'Courier')}):</strong> ${escapeEmailHtml(trackingNumber)}</p>` : ''}
      <div style="text-align:center;margin-top:20px;">
        <a href="${escapeEmailHtml(trackUrl)}" style="display:inline-block;background:#3B5EFF;color:#fff;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;margin-right:8px;">Track Order</a>
        <a href="${escapeEmailHtml(invoiceUrl)}" style="display:inline-block;border:1px solid rgba(245,241,234,0.25);color:#F5F1EA;font-weight:700;padding:11px 22px;border-radius:8px;text-decoration:none;">Download Invoice</a>
      </div>
    `,
  });

  return sendTransactionalEmail({
    type: 'order_status',
    recipient: recipientEmail,
    subject: `Order #${publicOrderId} is now ${status} — Fregoro Studios`,
    html,
    orderId,
  });
}

export async function sendOrderConfirmationEmails(order: {
  id: number;
  publicOrderId: string;
  customerName: string;
  customerEmail: string;
  subtotal?: number;
  discount?: number;
  shippingFee?: number;
  total: number;
}) {
  let items: Array<{
    productName: string;
    variantName: string;
    size: string;
    quantity: number;
    totalPrice: number;
  }> = order.id
    ? await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))
    : [];

  if (!items.length) {
    const sql = getPostgresSql();
    if (sql) {
      const pgItems = await sql`
        SELECT oi."productNameSnapshot", oi."skuSnapshot", oi.size, oi.quantity, oi."totalPrice"
        FROM public."OrderItem" oi
        INNER JOIN public."Order" o ON o.id = oi."orderId"
        WHERE o."publicOrderId" = ${order.publicOrderId}
      `.catch(() => []);
      items = pgItems.map((it: Record<string, unknown>) => ({
        productName: String(it.productNameSnapshot || 'Product'),
        variantName: String(it.skuSnapshot || 'Standard'),
        size: String(it.size || 'Standard'),
        quantity: Number(it.quantity || 1),
        totalPrice: Number(it.totalPrice || 0),
      }));
    }
  }
  const token = createInvoiceToken(order.publicOrderId, order.customerEmail);
  const invoiceUrl = `${getEmailBaseUrl()}/api/orders/${encodeURIComponent(order.publicOrderId)}/invoice?email=${encodeURIComponent(order.customerEmail)}&token=${encodeURIComponent(token)}`;
  const adminRecipient = getAdminContactEmail();

  const itemsHtml = items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid rgba(245,241,234,0.08);">${escapeEmailHtml(i.productName)} (${escapeEmailHtml(i.variantName)} · ${escapeEmailHtml(i.size)}) × ${i.quantity}</td><td style="padding:8px 0;text-align:right;border-bottom:1px solid rgba(245,241,234,0.08);">₹${i.totalPrice}</td></tr>`,
    )
    .join('');

  const discountHtml =
    order.discount && order.discount > 0
      ? `<p style="margin:6px 0;font-size:13px;color:#34d399;">Discount: -₹${order.discount.toLocaleString('en-IN')}</p>`
      : '';
  const deliveryHtml =
    typeof order.shippingFee === 'number'
      ? `<p style="margin:6px 0;font-size:13px;">Delivery Charge: <strong>${order.shippingFee > 0 ? `₹${order.shippingFee.toLocaleString('en-IN')}` : 'FREE'}</strong></p>`
      : '';

  const customerHtml = renderEmailShell({
    title: 'Order Confirmed',
    subtitle: `Order #${order.publicOrderId}`,
    badgeText: 'Paid & Confirmed',
    contentHtml: `
      <p style="margin:0 0 14px 0;">Thank you, <strong>${escapeEmailHtml(order.customerName)}</strong>. We are preparing your order for studio production.</p>
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:14px 0;font-size:13px;">${itemsHtml}</table>
      ${discountHtml}
      ${deliveryHtml}
      <p style="margin:14px 0 20px 0;font-size:16px;"><strong>Total Paid: ₹${order.total.toLocaleString('en-IN')}</strong></p>
      <div style="text-align:center;">
        <a href="${escapeEmailHtml(invoiceUrl)}" style="display:inline-block;background:#ED9518;color:#000;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;">Download Tax Invoice PDF →</a>
      </div>
    `,
  });

  const [customerRes, adminRes] = await Promise.all([
    sendTransactionalEmail({
      type: 'order_confirmation',
      recipient: order.customerEmail,
      subject: `Order Confirmed #${order.publicOrderId} — Fregoro Studios`,
      html: customerHtml,
      orderId: order.id,
    }),
    sendTransactionalEmail({
      type: 'order_admin',
      recipient: adminRecipient,
      subject: `New Paid Order #${order.publicOrderId} (₹${order.total})`,
      html: customerHtml,
      orderId: order.id,
    }),
  ]);

  return { customerRes, adminRes };
}

export async function retryEmailEvent(eventId: number): Promise<EmailSendResult> {
  const rows = await db.select().from(emailEvents).where(eq(emailEvents.id, eventId)).limit(1);
  if (!rows[0]) return { success: false, error: 'Email event not found' };
  const ev = rows[0];

  if (ev.requestId) {
    const reqs = await db
      .select()
      .from(bulkOrderRequests)
      .where(eq(bulkOrderRequests.id, ev.requestId))
      .limit(1);
    if (reqs[0]) {
      const arts = await db
        .select()
        .from(bulkOrderArtworks)
        .where(eq(bulkOrderArtworks.requestId, reqs[0].id));
      const res = await sendBulkOrderEmails({
        id: reqs[0].id,
        requestCode: reqs[0].requestCode,
        contactName: reqs[0].contactName,
        contactEmail: reqs[0].contactEmail,
        contactPhone: reqs[0].contactPhone,
        organization: reqs[0].organization,
        eventType: reqs[0].eventType,
        totalQuantity: reqs[0].totalQuantity,
        notes: reqs[0].notes,
        artworksCount: arts.length,
      });
      return { success: res.adminSent || res.customerSent, error: res.error };
    }
  }

  if (ev.submissionId) {
    const subs = await db
      .select()
      .from(contactSubmissions)
      .where(eq(contactSubmissions.id, ev.submissionId))
      .limit(1);
    if (subs[0]) {
      const res = await sendContactEmails(subs[0]);
      return { success: res.adminSent || res.customerSent, error: res.error };
    }
  }

  return { success: false, error: 'Retry without parent record is unsupported' };
}
