import { Hono } from 'hono';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { emailEvents } from '../db/schema';

export const webhooksRouter = new Hono();

function verifySvixSignature(
  rawBody: string,
  headers: { id: string; timestamp: string; signature: string },
  secret: string,
): boolean {
  try {
    const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
    const secretBytes = Buffer.from(cleanSecret, 'base64');
    const toSign = `${headers.id}.${headers.timestamp}.${rawBody}`;
    const expectedSig = crypto.createHmac('sha256', secretBytes).update(toSign).digest('base64');

    const passedSigs = headers.signature.split(' ');
    for (const item of passedSigs) {
      const [version, sig] = item.split(',');
      if (version === 'v1' && sig) {
        const sigBuf = Buffer.from(sig, 'utf8');
        const expectedBuf = Buffer.from(expectedSig, 'utf8');
        if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
          return true;
        }
      }
    }
    return false;
  } catch (err) {
    console.error('[Resend Webhook] Error verifying Svix signature:', err);
    return false;
  }
}

webhooksRouter.post('/resend', async (c) => {
  try {
    const rawBody = await c.req.text();
    const svixId = c.req.header('svix-id') || '';
    const svixTimestamp = c.req.header('svix-timestamp') || '';
    const svixSignature = c.req.header('svix-signature') || '';
    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;

    if (webhookSecret) {
      if (!svixId || !svixTimestamp || !svixSignature) {
        return c.json({ error: 'Missing webhook headers' }, 401);
      }

      const ts = parseInt(svixTimestamp, 10);
      if (!Number.isNaN(ts)) {
        const nowSec = Math.floor(Date.now() / 1000);
        if (Math.abs(nowSec - ts) > 300) {
          return c.json({ error: 'Webhook timestamp expired' }, 401);
        }
      }

      if (
        !verifySvixSignature(
          rawBody,
          { id: svixId, timestamp: svixTimestamp, signature: svixSignature },
          webhookSecret,
        )
      ) {
        return c.json({ error: 'Invalid signature' }, 401);
      }
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return c.json({ error: 'Invalid JSON payload' }, 400);
    }

    const eventType = String(payload.type || '');
    const eventData = (payload.data || {}) as Record<string, unknown>;
    const emailId = String(eventData.email_id || eventData.id || '');

    if (emailId) {
      let mappedStatus: 'sent' | 'delivered' | 'bounced' | 'failed' | 'pending' | null = null;
      let errorReason: string | null = null;

      switch (eventType) {
        case 'email.sent':
          mappedStatus = 'sent';
          break;
        case 'email.delivered':
          mappedStatus = 'delivered';
          break;
        case 'email.delivery_delayed':
          mappedStatus = 'pending';
          break;
        case 'email.bounced':
          mappedStatus = 'bounced';
          errorReason = JSON.stringify(eventData.bounce || 'Email bounced');
          break;
        case 'email.complained':
          mappedStatus = 'failed';
          errorReason = 'Recipient marked email as spam / complaint received';
          break;
      }

      if (mappedStatus) {
        const found = await db
          .select()
          .from(emailEvents)
          .where(eq(emailEvents.providerMessageId, emailId))
          .limit(1);
        if (found[0]) {
          await db
            .update(emailEvents)
            .set({
              status: mappedStatus,
              error: errorReason || found[0].error,
              updatedAt: new Date(),
            })
            .where(eq(emailEvents.id, found[0].id));
        }
      }
    }

    return c.json({ received: true });
  } catch (err) {
    console.error('[Resend Webhook] Handler error:', err);
    return c.json({ error: 'Internal server error processing webhook' }, 500);
  }
});
