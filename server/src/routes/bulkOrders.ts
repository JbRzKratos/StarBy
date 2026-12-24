import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { asc, desc, eq, or } from 'drizzle-orm';
import { db, getPostgresSql } from '../db';
import {
  bulkOrderArtworks,
  bulkOrderMessages,
  bulkOrderQuotes,
  bulkOrderRequests,
  bulkOrderStatusHistory,
  emailEvents,
} from '../db/schema';
import { getUserFromRequest, isSuperAdminEmail } from './auth';
import { sendBulkOrderEmails, sendBulkQuoteReadyEmail, getEmailBaseUrl } from '../services/email';
import {
  createCashfreeOrder,
  getCashfreeCredentials,
  getCashfreeOrderPayments,
  getCashfreeOrderStatus,
} from '../services/cashfree';
import { createRazorpayOrder } from '../services/razorpay';
import { resolvePgUserId } from '../services/account-store';
import {
  addPgBulkMessage,
  applyPgBulkCustomerAction,
  createPgBulkOrder,
  createPgBulkQuote,
  findPgBulkOrderByIdentifier,
  listPgBulkOrdersForCustomer,
  markPgBulkOrderPaid,
  setPgBulkQuoteGatewayOrder,
} from '../services/bulk-orders-store';
import {
  generatePresignedUploadUrl,
  getR2PublicUrl,
  isR2Configured,
  uploadWithLocalFallback,
} from '../services/r2';
import productsData from '../../../src/data/products.json';

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;

export const bulkOrdersRouter = new Hono();

bulkOrdersRouter.get('/apparel-options', (c) => {
  const apparelProducts = (productsData as Array<Record<string, any>>).filter((p) =>
    ['tees', 'oversized-tees', 'hoodies', 'polos', 'sweatshirts', 'jerseys'].includes(
      String(p.categorySlug || ''),
    ),
  );

  const standardApparelTypes = [
    {
      id: 'oversized-t-shirt',
      name: 'Oversized T-Shirt',
      categorySlug: 'oversized-tees',
      description: '240 GSM heavyweight, drop-shoulder luxury streetwear fit. Boxy silhouette.',
      recommendedFabric: '240 GSM French Terry / Bio-Washed Cotton',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Charcoal', hex: '#2A2A2E' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Beige / Sand', hex: '#D7C4A5' },
        { name: 'Dusky Pink', hex: '#DDA7A5' },
        { name: 'Maroon', hex: '#6B1D2F' },
        { name: 'Forest Green', hex: '#1B4332' },
      ],
    },
    {
      id: 'regular-fit-t-shirt',
      name: 'Regular Fit Classic T-Shirt',
      categorySlug: 'tees',
      description: '180–200 GSM 100% combed cotton, pre-shrunk, soft-flow dyed fabric.',
      recommendedFabric: '180–200 GSM Combed Cotton',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Charcoal Grey', hex: '#333333' },
        { name: 'Royal Blue', hex: '#0057FF' },
        { name: 'Red', hex: '#C1121F' },
        { name: 'Olive Green', hex: '#556B2F' },
        { name: 'Yellow', hex: '#FFB703' },
      ],
    },
    {
      id: 'heavyweight-hoodie',
      name: 'Heavyweight Pullover Hoodie',
      categorySlug: 'hoodies',
      description: '320–350 GSM premium 3-thread fleece, double-layered hood, ribbed cuffs.',
      recommendedFabric: '320 GSM 100% Cotton Fleece',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Heather Grey', hex: '#8E9196' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Mocha Brown', hex: '#4A3728' },
        { name: 'Emerald Green', hex: '#1B4332' },
      ],
    },
    {
      id: 'polo-t-shirt',
      name: 'Polo T-Shirt (Corporate & Event)',
      categorySlug: 'polos',
      description: '220 GSM honeycomb pique cotton, ribbed collar with tipping, formal & smart.',
      recommendedFabric: '220 GSM Matty Pique Cotton',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'White', hex: '#F9F9F9' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Royal Blue', hex: '#0057FF' },
        { name: 'Burgundy', hex: '#5E1914' },
        { name: 'Anthracite Grey', hex: '#383838' },
      ],
    },
    {
      id: 'crewneck-sweatshirt',
      name: 'Crewneck Sweatshirt',
      categorySlug: 'sweatshirts',
      description: '280 GSM soft brushed fleece, rib knit collar & hem, timeless teamwear.',
      recommendedFabric: '280 GSM Brushed Cotton Fleece',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black', hex: '#121214' },
        { name: 'Off White', hex: '#F3EFE6' },
        { name: 'Navy Blue', hex: '#1B263B' },
        { name: 'Grey Melange', hex: '#A3A3A3' },
        { name: 'Sage Green', hex: '#879883' },
      ],
    },
    {
      id: 'sports-jersey',
      name: 'Custom Sports & Esports Jersey',
      categorySlug: 'jerseys',
      description: '160 GSM moisture-wicking quick-dry polyester, all-over dye sublimation.',
      recommendedFabric: '160 GSM Micro-Polyester Dry-Fit',
      sizes: [...STANDARD_SIZES],
      colors: [
        { name: 'Black / Red', hex: '#121214' },
        { name: 'Navy / Cyan', hex: '#0A2540' },
        { name: 'White / Gold', hex: '#FAFAFA' },
        { name: 'Full Custom Sublimation', hex: '#3B5EFF' },
      ],
    },
    {
      id: 'custom-apparel-other',
      name: 'Other / Custom Requirement',
      categorySlug: 'other',
      description: 'Custom cut & sew, jackets, aprons, caps, tote bags, or specialized merchandise.',
      recommendedFabric: 'Custom per specification',
      sizes: [...STANDARD_SIZES],
      colors: [{ name: 'Custom Color / Pantone', hex: '#777777' }],
    },
  ];

  const enriched = standardApparelTypes.map((item) => {
    const match = apparelProducts.find(
      (p) =>
        p.categorySlug === item.categorySlug ||
        String(p.name || '').toLowerCase().includes(item.name.toLowerCase().split(' ')[0]),
    );
    if (match && Array.isArray(match.variants) && match.variants.length > 0) {
      const colorMap = new Map<string, { name: string; hex: string }>();
      item.colors.forEach((col) => colorMap.set(col.name.toLowerCase(), col));
      match.variants.forEach((v: Record<string, any>) => {
        const colName = String(v.color || v.name || '');
        if (colName) {
          colorMap.set(colName.toLowerCase(), { name: colName, hex: String(v.colorHex || '#121214') });
        }
      });
      return { ...item, productId: match.id, colors: Array.from(colorMap.values()) };
    }
    return item;
  });

  return c.json({ success: true, apparelTypes: enriched });
});

bulkOrdersRouter.get('/', async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const pgUserId = await resolvePgUserId(user);

  const pgRequests = user ? await listPgBulkOrdersForCustomer(pgUserId, user.email) : null;
  if (pgRequests !== null) {
    return c.json({ ok: true, requests: pgRequests });
  }

  const requests = await db
    .select()
    .from(bulkOrderRequests)
    .where(
      user
        ? or(
            eq(bulkOrderRequests.userId, user.id),
            eq(bulkOrderRequests.sessionId, sessionId),
          )
        : eq(bulkOrderRequests.sessionId, sessionId),
    )
    .orderBy(desc(bulkOrderRequests.createdAt));

  return c.json({ ok: true, requests });
});

const bulkCreateSchema = z.object({
  contactName: z.string().trim().min(2),
  contactEmail: z.string().trim().email().optional(),
  email: z.string().trim().email().optional(),
  contactPhone: z.string().trim().min(10).optional(),
  phone: z.string().trim().min(10).optional(),
  organization: z.string().trim().optional().default(''),
  companyName: z.string().trim().optional().default(''),
  eventName: z.string().trim().optional().default(''),
  eventType: z.string().trim().optional().default('Corporate / Team'),
  orderType: z.string().trim().optional().default('custom'),
  estimatedQuantity: z.number().int().nonnegative().nullable().optional(),
  totalQuantity: z.number().int().nonnegative().optional().default(0),
  requiredDeliveryDate: z.string().nullable().optional(),
  eventDate: z.string().nullable().optional(),
  isUrgent: z.boolean().optional().default(false),
  websiteOrSocial: z.string().nullable().optional(),
  budgetRange: z.string().nullable().optional(),
  shippingMethod: z.string().trim().optional().default('delivery'),
  shippingAddress: z.record(z.unknown()).nullable().optional(),
  deliveryAddress: z.record(z.unknown()).nullable().optional(),
  packagingPreference: z.string().nullable().optional(),
  packagingOption: z.string().nullable().optional(),
  packagingNotes: z.string().nullable().optional(),
  customLabelOption: z.string().nullable().optional(),
  brandingOption: z.string().nullable().optional(),
  customLabelNotes: z.string().nullable().optional(),
  brandingNotes: z.string().nullable().optional(),
  printingMethodPreference: z.string().nullable().optional(),
  generalDesignNotes: z.string().nullable().optional(),
  contactPreference: z.string().nullable().optional(),
  notes: z.string().trim().optional().default(''),
  customerNotes: z.string().trim().optional().default(''),
  items: z.array(z.record(z.unknown())).min(1),
  artworks: z.array(z.record(z.unknown())).optional().default([]),
  estimatedTotal: z.number().int().nonnegative().optional().default(0),
});

async function findBulkRequestByIdentifier(idOrCode: string) {
  const numId = Number(idOrCode);
  const rows = await db
    .select()
    .from(bulkOrderRequests)
    .where(
      Number.isFinite(numId)
        ? or(eq(bulkOrderRequests.id, numId), eq(bulkOrderRequests.requestCode, idOrCode))
        : eq(bulkOrderRequests.requestCode, idOrCode),
    )
    .limit(1);
  return rows[0] || null;
}

bulkOrdersRouter.post('/upload', async (c) => {
  try {
    const contentType = c.req.header('content-type') || '';
    const sessionId = c.req.header('x-cart-session') || 'guest-default';
    const allowed = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/svg+xml',
      'application/pdf',
    ];
    const maxBytes = 50 * 1024 * 1024;

    if (contentType.includes('application/json')) {
      const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;
      const fileType = String(body.fileType || '').toLowerCase();
      const fileName = String(body.fileName || 'artwork.png');
      const fileSize = Number(body.fileSize || 0);
      const placement = String(body.placement || 'front');

      if (!fileType || !allowed.includes(fileType)) {
        return c.json(
          { success: false, message: 'Invalid file format. Allowed: PNG, JPG, JPEG, WEBP, PDF, SVG.' },
          400,
        );
      }
      if (fileSize > maxBytes) {
        return c.json({ success: false, message: 'File exceeds 50MB limit' }, 400);
      }
      if (!isR2Configured()) {
        return c.json({ success: false, message: 'Presigned URL generation unavailable' }, 503);
      }

      const presigned = await generatePresignedUploadUrl(`bulk_${placement}`, fileName, fileType, 300);
      return c.json({
        success: true,
        mode: 'presigned',
        uploadUrl: presigned.uploadUrl,
        publicUrl: getR2PublicUrl(presigned.objectKey),
        objectKey: presigned.objectKey,
        fileName,
        fileType,
      });
    }

    const fd = await c.req.formData();
    const file = fd.get('file') as File | null;
    const placement = String(fd.get('placement') || 'front');
    if (!file) {
      return c.json({ success: false, message: 'No artwork file uploaded' }, 400);
    }
    const fileType = file.type.toLowerCase();
    if (!allowed.includes(fileType)) {
      return c.json(
        { success: false, message: 'Invalid file format. Only PNG, JPG, JPEG, WEBP, PDF, and SVG are supported.' },
        400,
      );
    }
    if (file.size > maxBytes) {
      return c.json({ success: false, message: 'File size exceeds 50MB maximum limit.' }, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await uploadWithLocalFallback({
      buffer,
      fileName: `bulk_${placement}_${file.name}`,
      mimeType: fileType,
      sessionId,
      prefix: `bulk_${placement}`,
    });

    return c.json({
      success: true,
      fileUrl: stored.publicUrl,
      fileKey: stored.objectKey,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      placement,
    });
  } catch (err) {
    console.error('[bulk-orders/upload] error:', err);
    return c.json({ success: false, message: 'Internal error processing artwork upload' }, 500);
  }
});

bulkOrdersRouter.post('/', zValidator('json', bulkCreateSchema), async (c) => {
  const sessionId = c.req.header('x-cart-session') || 'guest-default';
  const user = await getUserFromRequest(c.req.header('authorization'));
  const body = c.req.valid('json');

  const contactEmail = body.contactEmail || body.email || '';
  const contactPhone = body.contactPhone || body.phone || '';
  if (!contactEmail || contactPhone.length < 10) {
    return c.json({ ok: false, success: false, message: 'Valid contact email and phone are required' }, 400);
  }

  const requestCode = `BLK-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

  const computedTotalQty =
    body.totalQuantity ||
    body.items.reduce(
      (sum, it) =>
        sum +
        Number(
          (it as Record<string, any>).totalQuantity ||
            (it as Record<string, any>).quantity ||
            0,
        ),
      0,
    );

  // Persist to Supabase Postgres first so Admin & customer pages see it across restarts
  const pgCreated = await createPgBulkOrder({
    user,
    requestCode,
    body: { ...body, email: contactEmail, phone: contactPhone },
  });

  // Mirror in PGlite as offline fallback
  let localCreated: any = null;
  try {
    const [inserted] = await db
      .insert(bulkOrderRequests)
      .values({
        requestCode,
        sessionId,
        userId: user?.id ?? null,
        contactName: body.contactName,
        contactEmail,
        contactPhone,
        organization: body.organization || body.companyName || '',
        companyName: body.companyName || body.organization || '',
        eventName: body.eventName || '',
        eventType: body.eventType || 'Corporate / Team',
        orderType: body.orderType || 'custom',
        totalQuantity: pgCreated?.totalQuantity ?? computedTotalQty,
        requiredDeliveryDate: body.requiredDeliveryDate ?? null,
        eventDate: body.eventDate ?? null,
        isUrgent: Boolean(body.isUrgent),
        shippingMethod: body.shippingMethod || 'delivery',
        shippingAddress: (body.deliveryAddress || body.shippingAddress) ?? null,
        packagingPreference: (body.packagingOption || body.packagingPreference) ?? null,
        packagingNotes: body.packagingNotes ?? null,
        customLabelOption: (body.brandingOption || body.customLabelOption) ?? null,
        customLabelNotes: (body.brandingNotes || body.customLabelNotes) ?? null,
        contactPreference: body.contactPreference ?? null,
        notes: body.notes || body.customerNotes || '',
        items: body.items,
        estimatedTotal: body.estimatedTotal || 0,
      })
      .returning();
    localCreated = inserted;

    if (Array.isArray(body.artworks) && body.artworks.length > 0 && inserted?.id) {
      await db.insert(bulkOrderArtworks).values(
        body.artworks.map((a: Record<string, any>) => ({
          requestId: inserted.id,
          placement: String(a.placement || 'front'),
          label: typeof a.label === 'string' ? a.label : null,
          fileUrl: String(a.fileUrl || ''),
          fileKey: typeof a.fileKey === 'string' ? a.fileKey : null,
          fileName: String(a.fileName || 'artwork.png'),
          fileType: String(a.fileType || 'image/png'),
          fileSize: typeof a.fileSize === 'number' ? a.fileSize : null,
          printSize: typeof a.printSize === 'string' ? a.printSize : null,
          dimensionsMm: typeof a.dimensionsMm === 'string' ? a.dimensionsMm : null,
        })),
      );
    }

    if (inserted?.id) {
      await db.insert(bulkOrderStatusHistory).values({
        requestId: inserted.id,
        oldStatus: null,
        newStatus: 'submitted',
        changedBy: body.contactName,
        note: 'Bulk order request submitted',
      });
    }
  } catch (err) {
    console.warn('[BulkOrders] PGlite mirror skipped:', err);
  }

  const emailStatus = await sendBulkOrderEmails({
    id: pgCreated?.id || localCreated?.id || requestCode,
    pgRequestId: pgCreated?.id,
    requestCode,
    contactName: body.contactName,
    contactEmail,
    contactPhone,
    organization: body.companyName || body.organization || '',
    eventType: body.orderType || body.eventType || 'Custom',
    totalQuantity: pgCreated?.totalQuantity ?? computedTotalQty,
    notes: body.customerNotes || body.notes || body.generalDesignNotes || '',
    artworksCount: body.artworks?.length || 0,
  }).catch((err) => {
    console.warn('[BulkOrders] Email notify error:', err);
    return { adminSent: false, customerSent: false, error: 'Email error' };
  });

  const finalId = pgCreated?.id || String(localCreated?.id || requestCode);
  return c.json(
    {
      ok: true,
      success: true,
      requestId: finalId,
      requestNumber: requestCode,
      emailStatus,
      request: {
        ...(localCreated || {}),
        id: finalId,
        requestCode,
        requestNumber: requestCode,
      },
    },
    201,
  );
});

bulkOrdersRouter.get('/:code', async (c) => {
  const code = c.req.param('code');
  const user = await getUserFromRequest(c.req.header('authorization'));
  const sessionId = c.req.header('x-cart-session') || '';
  const isStaff = Boolean(user && (isSuperAdminEmail(user.email) || user.role === 'STAFF' || user.role === 'ADMIN'));

  const pgFound = await findPgBulkOrderByIdentifier(code);
  if (pgFound) {
    const isOwner = Boolean(
      (user && (pgFound.userId === user.supabaseId || pgFound.email.toLowerCase() === user.email.toLowerCase())) ||
        pgFound.requestNumber.toLowerCase() === code.toLowerCase() ||
        pgFound.id === code,
    );
    if (!isStaff && !isOwner) {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    return c.json({
      ok: true,
      success: true,
      isStaff,
      request: pgFound,
    });
  }

  const found = await findBulkRequestByIdentifier(code);
  if (!found) {
    return c.json({ ok: false, success: false, error: 'Bulk request not found.', message: 'Request not found' }, 404);
  }

  const isOwner = Boolean((user && found.userId === user.id) || (sessionId && found.sessionId === sessionId));
  const isPublicCodeLookup = found.requestCode === code;

  if (!isStaff && !isOwner && !isPublicCodeLookup) {
    return c.json({ success: false, message: 'Unauthorized' }, 403);
  }

  const [artworks, quotes, statusHistory, messages, emails] = await Promise.all([
    db.select().from(bulkOrderArtworks).where(eq(bulkOrderArtworks.requestId, found.id)),
    db.select().from(bulkOrderQuotes).where(eq(bulkOrderQuotes.requestId, found.id)).orderBy(desc(bulkOrderQuotes.version)),
    db.select().from(bulkOrderStatusHistory).where(eq(bulkOrderStatusHistory.requestId, found.id)).orderBy(desc(bulkOrderStatusHistory.createdAt)),
    db.select().from(bulkOrderMessages).where(eq(bulkOrderMessages.requestId, found.id)).orderBy(asc(bulkOrderMessages.createdAt)),
    db.select().from(emailEvents).where(eq(emailEvents.requestId, found.id)).orderBy(desc(emailEvents.createdAt)),
  ]);

  return c.json({
    ok: true,
    success: true,
    isStaff,
    request: {
      ...found,
      id: String(found.id),
      requestNumber: found.requestCode,
      email: found.contactEmail,
      phone: found.contactPhone,
      customerNotes: found.notes,
      artworks,
      quotes,
      statusHistory,
      messages,
      emailEvents: emails,
    },
  });
});

bulkOrdersRouter.patch('/:code', async (c) => {
  const code = c.req.param('code');
  const user = await getUserFromRequest(c.req.header('authorization'));
  const sessionId = c.req.header('x-cart-session') || '';
  const isStaff = Boolean(user && (isSuperAdminEmail(user.email) || user.role === 'STAFF' || user.role === 'ADMIN'));
  const body = (await c.req.json().catch(() => ({}))) as { action?: string; notes?: string };

  if (body.action !== 'accept_quote' && body.action !== 'request_changes') {
    return c.json({ success: false, message: 'Unsupported action' }, 400);
  }

  const pgFound = await findPgBulkOrderByIdentifier(code);
  if (pgFound) {
    const isOwner = Boolean(
      (user && (pgFound.userId === user.supabaseId || pgFound.email.toLowerCase() === user.email.toLowerCase())) ||
        pgFound.requestNumber.toLowerCase() === code.toLowerCase() ||
        pgFound.id === code,
    );
    if (!isStaff && !isOwner) {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    const actorName = user?.fullName || pgFound.contactName || 'Customer';
    const res = await applyPgBulkCustomerAction(code, body.action, actorName, body.notes);
    if (!res || 'error' in res) {
      if (res && res.error === 'no_quote') {
        return c.json({ success: false, message: 'No quote found to accept' }, 400);
      }
      return c.json({ success: false, message: 'Request not found' }, 404);
    }
    return c.json({
      success: true,
      message:
        body.action === 'accept_quote'
          ? 'Quote accepted successfully! You can now proceed to payment.'
          : 'Revision request submitted successfully.',
    });
  }

  const found = await findBulkRequestByIdentifier(code);
  if (!found) {
    return c.json({ success: false, message: 'Request not found' }, 404);
  }

  const isOwner = Boolean((user && found.userId === user.id) || (sessionId && found.sessionId === sessionId) || found.requestCode === code);
  if (!isStaff && !isOwner) {
    return c.json({ success: false, message: 'Unauthorized' }, 403);
  }

  const actorName = user?.fullName || found.contactName || 'Customer';

  if (body.action === 'accept_quote') {
    const quotes = await db
      .select()
      .from(bulkOrderQuotes)
      .where(eq(bulkOrderQuotes.requestId, found.id))
      .orderBy(desc(bulkOrderQuotes.version))
      .limit(1);
    const latestQuote = quotes[0];
    if (!latestQuote) {
      return c.json({ success: false, message: 'No quote found to accept' }, 400);
    }

    await db.update(bulkOrderQuotes).set({ status: 'accepted', acceptedAt: new Date() }).where(eq(bulkOrderQuotes.id, latestQuote.id));
    await db.update(bulkOrderRequests).set({ status: 'approved', updatedAt: new Date() }).where(eq(bulkOrderRequests.id, found.id));
    await db.insert(bulkOrderStatusHistory).values({
      requestId: found.id,
      oldStatus: found.status,
      newStatus: 'approved',
      changedBy: actorName,
      note: `Customer accepted Quote v${latestQuote.version} (₹${latestQuote.total})`,
    });

    return c.json({ success: true, message: 'Quote accepted successfully! You can now proceed to payment.' });
  }

  const note = body.notes?.trim() || 'Customer requested revisions to the quote.';
  await db.update(bulkOrderRequests).set({ status: 'under_review', updatedAt: new Date() }).where(eq(bulkOrderRequests.id, found.id));
  await db.insert(bulkOrderStatusHistory).values({
    requestId: found.id,
    oldStatus: found.status,
    newStatus: 'under_review',
    changedBy: actorName,
    note: `Revision requested: ${note}`,
  });
  await db.insert(bulkOrderMessages).values({
    requestId: found.id,
    sender: 'customer',
    senderName: actorName,
    message: `Revision Requested:\n${note}`,
  });
  return c.json({ success: true, message: 'Revision request submitted successfully.' });
});

bulkOrdersRouter.post('/:code/messages', async (c) => {
  const code = c.req.param('code');
  const body = (await c.req.json().catch(() => ({}))) as { message?: string };
  if (!body.message?.trim()) {
    return c.json({ success: false, message: 'Message cannot be empty' }, 400);
  }

  const user = await getUserFromRequest(c.req.header('authorization'));
  const isStaff = Boolean(user && (isSuperAdminEmail(user.email) || user.role === 'STAFF' || user.role === 'ADMIN'));
  const sender = isStaff ? 'admin' : 'customer';

  const pgFound = await findPgBulkOrderByIdentifier(code);
  if (pgFound) {
    const senderName = user?.fullName || (isStaff ? 'Fregoro Team' : pgFound.contactName);
    const created = await addPgBulkMessage(code, sender, senderName, body.message.trim());
    return c.json({ success: true, message: created }, 201);
  }

  const found = await findBulkRequestByIdentifier(code);
  if (!found) {
    return c.json({ success: false, message: 'Request not found' }, 404);
  }

  const senderName = user?.fullName || (isStaff ? 'Fregoro Team' : found.contactName);
  const [created] = await db
    .insert(bulkOrderMessages)
    .values({
      requestId: found.id,
      sender,
      senderName,
      message: body.message.trim(),
    })
    .returning();

  return c.json({ success: true, message: created }, 201);
});

bulkOrdersRouter.post('/:code/quote', async (c) => {
  const user = await getUserFromRequest(c.req.header('authorization'));
  if (!user || (!isSuperAdminEmail(user.email) && user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return c.json({ success: false, message: 'Unauthorized' }, 403);
  }

  const code = c.req.param('code');
  const body = (await c.req.json().catch(() => ({}))) as Record<string, any>;

  const pgResult = await createPgBulkQuote(code, user.fullName || user.email, body);
  if (pgResult) {
    if (pgResult.request.email) {
      await sendBulkQuoteReadyEmail({
        pgRequestId: pgResult.request.id,
        requestCode: pgResult.request.requestNumber,
        contactName: pgResult.request.contactName || 'Customer',
        contactEmail: pgResult.request.email,
        version: Number(pgResult.quote.version || 1),
        total: Number(pgResult.quote.total || 0),
        notes: pgResult.quote.notes ? String(pgResult.quote.notes) : undefined,
      }).catch((err) => console.warn('[BulkQuote] Email notify error:', err));
    }
    return c.json(
      { success: true, quote: pgResult.quote, message: `Quote v${pgResult.quote.version} published` },
      201,
    );
  }

  const found = await findBulkRequestByIdentifier(code);
  if (!found) return c.json({ success: false, message: 'Request not found' }, 404);

  const existing = await db
    .select()
    .from(bulkOrderQuotes)
    .where(eq(bulkOrderQuotes.requestId, found.id))
    .orderBy(desc(bulkOrderQuotes.version))
    .limit(1);
  const version = (existing[0]?.version || 0) + 1;
  const total = Math.round(Number(body.total || 0));

  const [quote] = await db
    .insert(bulkOrderQuotes)
    .values({
      requestId: found.id,
      version,
      status: 'sent',
      garmentPrice: Math.round(Number(body.garmentPrice || 0)),
      printingPrice: Math.round(Number(body.printingPrice || 0)),
      setupFee: Math.round(Number(body.setupFee || 0)),
      packagingFee: Math.round(Number(body.packagingFee || 0)),
      shippingFee: Math.round(Number(body.shippingFee || 0)),
      urgencyFee: Math.round(Number(body.urgencyFee || 0)),
      otherFees: Math.round(Number(body.otherFees || 0)),
      subtotal: Math.round(Number(body.subtotal || total)),
      discount: Math.round(Number(body.discount || 0)),
      tax: Math.round(Number(body.tax || 0)),
      total,
      notes: String(body.notes || ''),
      expiresAt: new Date(Date.now() + Number(body.expiresDays || 14) * 86400 * 1000),
    })
    .returning();

  await db.update(bulkOrderRequests).set({ status: 'quote_sent', updatedAt: new Date() }).where(eq(bulkOrderRequests.id, found.id));
  await db.insert(bulkOrderStatusHistory).values({
    requestId: found.id,
    oldStatus: found.status,
    newStatus: 'quote_sent',
    changedBy: user.fullName || user.email,
    note: `Quote v${version} generated for ₹${total}`,
  });

  return c.json({ success: true, quote, message: `Quote v${version} published` }, 201);
});

bulkOrdersRouter.post('/:code/checkout', async (c) => {
  const code = c.req.param('code');
  const pgFound = await findPgBulkOrderByIdentifier(code);
  const foundLocal = pgFound ? null : await findBulkRequestByIdentifier(code);

  const reqObj = pgFound || (foundLocal
    ? {
        id: String(foundLocal.id),
        requestNumber: foundLocal.requestCode,
        contactName: foundLocal.contactName,
        email: foundLocal.contactEmail,
        phone: foundLocal.contactPhone,
      }
    : null);

  if (!reqObj) {
    return c.json({ success: false, message: 'Bulk order request not found' }, 404);
  }

  let latestQuote: { id: string | number; total: number } | null = null;
  if (pgFound) {
    latestQuote = pgFound.quotes?.[0] ? { id: pgFound.quotes[0].id, total: Number(pgFound.quotes[0].total || 0) } : null;
  } else if (foundLocal) {
    const [q] = await db
      .select()
      .from(bulkOrderQuotes)
      .where(eq(bulkOrderQuotes.requestId, foundLocal.id))
      .orderBy(desc(bulkOrderQuotes.version))
      .limit(1);
    latestQuote = q ? { id: q.id, total: Number(q.total || 0) } : null;
  }

  if (!latestQuote || latestQuote.total <= 0) {
    return c.json(
      { success: false, message: 'No active quote found for this bulk order request.' },
      400,
    );
  }

  const cashfreeCreds = getCashfreeCredentials();
  if (cashfreeCreds.configured) {
    try {
      const cfOrderId = `cf_blk_${reqObj.requestNumber.replace(/[^a-zA-Z0-9_-]/g, '')}_${Date.now().toString(36)}`;
      const returnUrl = `${getEmailBaseUrl()}/bulk-orders/request?id=${encodeURIComponent(reqObj.requestNumber)}&cf_order_id={order_id}`;
      const cfOrder = await createCashfreeOrder({
        orderId: cfOrderId,
        orderAmount: latestQuote.total,
        orderCurrency: 'INR',
        customerDetails: {
          customerId: `cust_${reqObj.email.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)}`,
          customerName: reqObj.contactName || 'Customer',
          customerEmail: reqObj.email,
          customerPhone: reqObj.phone,
        },
        orderMeta: { returnUrl },
        orderNote: `Fregoro Bulk Order ${reqObj.requestNumber}`,
      });

      if (pgFound && typeof latestQuote.id === 'string') {
        await setPgBulkQuoteGatewayOrder(latestQuote.id, cfOrder.order_id);
      }

      return c.json({
        success: true,
        paymentGateway: 'cashfree',
        cashfreeOrderId: cfOrder.order_id,
        paymentSessionId: cfOrder.payment_session_id,
        cashfreeEnvironment: cashfreeCreds.environment,
        total: latestQuote.total,
        requestCode: reqObj.requestNumber,
        customer: {
          name: reqObj.contactName,
          email: reqObj.email,
          contact: reqObj.phone,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to initiate Cashfree payment';
      return c.json({ success: false, message }, 400);
    }
  }

  try {
    const rzpOrder = await createRazorpayOrder({
      amountInInr: latestQuote.total,
      currency: 'INR',
      receipt: `BLK-${reqObj.requestNumber}`.slice(0, 40),
      notes: {
        bulkRequestCode: reqObj.requestNumber,
        customerEmail: reqObj.email,
      },
    });

    return c.json({
      success: true,
      paymentGateway: 'razorpay',
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: rzpOrder.keyId,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      total: latestQuote.total,
      requestCode: reqObj.requestNumber,
      customer: {
        name: reqObj.contactName,
        email: reqObj.email,
        contact: reqObj.phone,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment gateway is not configured';
    return c.json({ success: false, message }, 503);
  }
});

bulkOrdersRouter.post('/:code/verify-payment', async (c) => {
  const code = c.req.param('code');
  const body = (await c.req.json().catch(() => ({}))) as { cfOrderId?: string };
  const cfOrderId = String(body.cfOrderId || '').trim();
  if (!cfOrderId) {
    return c.json({ success: false, message: 'Missing Cashfree order ID' }, 400);
  }

  const [cfOrder, payments] = await Promise.all([
    getCashfreeOrderStatus(cfOrderId),
    getCashfreeOrderPayments(cfOrderId),
  ]);

  const paidPayment = payments.find(
    (p) => String(p.payment_status || '').toUpperCase() === 'SUCCESS',
  );
  const isPaid =
    Boolean(paidPayment) ||
    String(cfOrder?.order_status || '').toUpperCase() === 'PAID';

  if (!isPaid) {
    return c.json(
      { success: false, paid: false, message: 'Payment is not confirmed yet.' },
      400,
    );
  }

  const updated = await markPgBulkOrderPaid(
    code,
    cfOrderId,
    paidPayment?.cf_payment_id ? String(paidPayment.cf_payment_id) : null,
  );
  if (!updated && getPostgresSql()) {
    return c.json({ success: false, message: 'Bulk order request not found' }, 404);
  }

  return c.json({
    success: true,
    paid: true,
    message: 'Payment verified and bulk order moved to Paid & Confirmed!',
  });
});
