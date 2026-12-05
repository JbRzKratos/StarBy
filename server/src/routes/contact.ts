import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { db } from '../db';
import { contactSubmissions, newsletterSubscribers } from '../db/schema';

export const contactRouter = new Hono();

const contactSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  subject: z.string().trim().min(2).default('General Inquiry'),
  message: z.string().trim().min(5),
});

contactRouter.post('/contact', zValidator('json', contactSchema), async (c) => {
  const data = c.req.valid('json');
  const [inserted] = await db
    .insert(contactSubmissions)
    .values(data)
    .returning();
  return c.json({ ok: true, id: inserted.id }, 201);
});

const newsletterSchema = z.object({
  email: z.string().trim().email(),
});

contactRouter.post(
  '/newsletter',
  zValidator('json', newsletterSchema),
  async (c) => {
    const { email } = c.req.valid('json');
    await db
      .insert(newsletterSubscribers)
      .values({ email })
      .onConflictDoNothing({ target: newsletterSubscribers.email });
    return c.json({ ok: true, email }, 201);
  },
);
