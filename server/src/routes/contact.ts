import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../db';
import { contactSubmissions, newsletterSubscribers } from '../db/schema';
import { sendContactEmails } from '../services/email';

export const contactRouter = new Hono();

const contactSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().optional().default(''),
  company: z.string().trim().optional().default(''),
  subject: z.string().trim().min(2).default('General Inquiry'),
  message: z.string().trim().min(5),
});

contactRouter.post('/contact', zValidator('json', contactSchema), async (c) => {
  const data = c.req.valid('json');
  const [inserted] = await db
    .insert(contactSubmissions)
    .values({
      ...data,
      emailStatus: 'pending',
    })
    .returning();

  const emailRes = await sendContactEmails({
    id: inserted.id,
    name: inserted.name,
    email: inserted.email,
    phone: inserted.phone,
    company: inserted.company,
    subject: inserted.subject,
    message: inserted.message,
  }).catch((err) => {
    console.warn('[Contact] Email dispatch error:', err);
    return { adminSent: false, customerSent: false, error: 'Email dispatch failed' };
  });

  return c.json(
    {
      ok: true,
      success: true,
      id: inserted.id,
      emailSent: emailRes.adminSent || emailRes.customerSent,
    },
    201,
  );
});

const newsletterSchema = z.object({
  email: z.string().trim().email(),
});

contactRouter.post('/newsletter', zValidator('json', newsletterSchema), async (c) => {
  const email = c.req.valid('json').email.toLowerCase();
  const inserted = await db
    .insert(newsletterSubscribers)
    .values({ email })
    .onConflictDoNothing({ target: newsletterSubscribers.email })
    .returning({ id: newsletterSubscribers.id });

  if (!inserted[0]) {
    return c.json({ ok: false, success: false, message: 'This email is already subscribed.' }, 400);
  }
  return c.json({ ok: true, success: true, email, message: 'Successfully subscribed!' }, 201);
});
