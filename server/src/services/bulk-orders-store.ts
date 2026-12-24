import crypto from 'node:crypto';
import { getPostgresSql } from '../db';
import { resolvePgUserId } from './account-store';
import type { AuthActor } from '../middleware/auth';

function parseDateOrNull(val: unknown): Date | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

function computeMatrixTotal(matrix: unknown): number {
  if (!Array.isArray(matrix)) return 0;
  return matrix.reduce((sum, row: any) => {
    const sizes = row?.sizes && typeof row.sizes === 'object' ? row.sizes : {};
    const rowQty = Object.values(sizes).reduce(
      (s: number, q: unknown) => s + (Number(q) || 0),
      0,
    );
    return sum + rowQty;
  }, 0);
}

function normalizeColorRows(matrix: unknown): Array<{
  color: string;
  hex?: string;
  sizes: Record<string, number>;
}> {
  if (!Array.isArray(matrix)) return [];
  return matrix.map((row: any) => ({
    color: String(row?.color || row?.colorName || 'Default'),
    hex: row?.hex || row?.colorHex || undefined,
    sizes:
      row?.sizes && typeof row.sizes === 'object'
        ? (row.sizes as Record<string, number>)
        : {},
  }));
}

function hydrateBulkRequestRow(row: Record<string, any>) {
  const shippingAddress = parseJsonField<Record<string, any> | null>(
    row.shippingAddress,
    null,
  );
  const status = String(row.status || 'new');
  return {
    ...row,
    id: String(row.id),
    userId: row.userId ? String(row.userId) : null,
    requestNumber: String(row.requestNumber || row.id),
    requestCode: String(row.requestNumber || row.id),
    orderType: String(row.orderType || 'Custom'),
    eventName: row.eventName ? String(row.eventName) : null,
    companyName: row.companyName ? String(row.companyName) : null,
    organization: row.companyName ? String(row.companyName) : '',
    contactName: String(row.contactName || ''),
    customerName: String(row.contactName || ''),
    phone: String(row.phone || ''),
    contactPhone: String(row.phone || ''),
    email: String(row.email || ''),
    contactEmail: String(row.email || ''),
    estimatedQuantity:
      row.estimatedQuantity != null ? Number(row.estimatedQuantity) : null,
    totalQuantity: Number(row.totalQuantity || 0),
    isUrgent: Boolean(row.isUrgent),
    contactPreference: String(row.contactPreference || 'whatsapp'),
    customerNotes: row.customerNotes ? String(row.customerNotes) : '',
    notes: row.customerNotes ? String(row.customerNotes) : '',
    shippingMethod: String(row.shippingMethod || 'delivery'),
    shippingAddress,
    deliveryAddress: shippingAddress,
    packagingPreference: row.packagingPreference
      ? String(row.packagingPreference)
      : null,
    packagingNotes: row.packagingNotes ? String(row.packagingNotes) : null,
    customLabelOption: row.customLabelOption
      ? String(row.customLabelOption)
      : null,
    customLabelNotes: row.customLabelNotes ? String(row.customLabelNotes) : null,
    status,
    adminNotes: row.adminNotes ? String(row.adminNotes) : '',
  };
}

export async function createPgBulkOrder(input: {
  user: AuthActor | null;
  requestCode: string;
  body: Record<string, any>;
}): Promise<{ id: string; requestNumber: string; totalQuantity: number } | null> {
  const sql = getPostgresSql();
  if (!sql) return null;

  const b = input.body;
  const pgUserId = await resolvePgUserId(input.user);
  const reqId = `blk_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;

  const contactEmail = String(b.contactEmail || b.email || '').trim();
  const contactPhone = String(b.contactPhone || b.phone || '').trim();
  const companyName = String(b.companyName || b.organization || '').trim() || null;
  const customerNotes = String(b.customerNotes || b.notes || b.generalDesignNotes || '').trim() || null;
  const deliveryAddr = b.deliveryAddress || b.shippingAddress || null;
  const packagingPreference = b.packagingOption || b.packagingPreference || null;
  const customLabelOption = b.brandingOption || b.customLabelOption || null;
  const customLabelNotes = b.brandingNotes || b.customLabelNotes || null;

  const itemsList = Array.isArray(b.items) ? b.items : [];
  const normalizedItems = itemsList.map((it: Record<string, any>) => {
    const matrix = Array.isArray(it.sizeColorMatrix)
      ? it.sizeColorMatrix
      : Array.isArray(it.colorRows)
        ? it.colorRows
        : [];
    const qty = Number(it.totalQuantity || it.quantity || 0) || computeMatrixTotal(matrix);
    const placements = Array.isArray(it.printingPlacements)
      ? it.printingPlacements.map((p: unknown) => String(p))
      : null;
    const designNotes =
      [
        it.designNotes || it.notes || '',
        it.branding ? `Branding: ${it.branding}` : '',
        it.packaging ? `Packaging: ${it.packaging}` : '',
      ]
        .filter(Boolean)
        .join(' | ') || null;
    return {
      apparelType: String(it.apparelType || 'Custom Apparel'),
      productId: it.productId ? String(it.productId) : null,
      fabric: it.fabric ? String(it.fabric) : null,
      gsm: it.gsm ? String(it.gsm) : null,
      printingMethod: String(it.printingMethod || b.printingMethodPreference || 'DTF'),
      printingPlacements: placements,
      designNotes,
      totalQuantity: Math.max(0, Math.round(qty)),
      sizeColorMatrix: matrix,
    };
  });

  const computedTotalQty =
    Number(b.totalQuantity || 0) ||
    normalizedItems.reduce((sum, it) => sum + it.totalQuantity, 0);

  await sql`
    INSERT INTO public."BulkOrderRequest" (
      id, "requestNumber", "userId", "orderType", "eventName", "companyName",
      "contactName", phone, email, "estimatedQuantity", "totalQuantity",
      "requiredDeliveryDate", "eventDate", "isUrgent", "websiteOrSocial",
      "budgetRange", "contactPreference", "customerNotes", "shippingMethod",
      "shippingAddress", "packagingPreference", "packagingNotes",
      "customLabelOption", "customLabelNotes", status, "createdAt", "updatedAt"
    ) VALUES (
      ${reqId}, ${input.requestCode}, ${pgUserId},
      ${String(b.orderType || 'Custom')},
      ${b.eventName ? String(b.eventName) : null},
      ${companyName},
      ${String(b.contactName || 'Customer')},
      ${contactPhone},
      ${contactEmail},
      ${b.estimatedQuantity != null ? Number(b.estimatedQuantity) : computedTotalQty},
      ${Math.max(0, Math.round(computedTotalQty))},
      ${parseDateOrNull(b.requiredDeliveryDate)},
      ${parseDateOrNull(b.eventDate)},
      ${Boolean(b.isUrgent)},
      ${b.websiteOrSocial ? String(b.websiteOrSocial) : null},
      ${b.budgetRange ? String(b.budgetRange) : null},
      ${String(b.contactPreference || 'whatsapp')},
      ${customerNotes},
      ${String(b.shippingMethod || 'delivery')},
      ${deliveryAddr ? sql`${JSON.stringify(deliveryAddr)}::jsonb` : null},
      ${packagingPreference ? String(packagingPreference) : null},
      ${b.packagingNotes ? String(b.packagingNotes) : null},
      ${customLabelOption ? String(customLabelOption) : null},
      ${customLabelNotes ? String(customLabelNotes) : null},
      'new',
      NOW(),
      NOW()
    )
  `;

  for (const it of normalizedItems) {
    const itemId = `bi_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await sql`
      INSERT INTO public."BulkOrderItem" (
        id, "requestId", "apparelType", "productId", fabric, gsm,
        "printingMethod", "printingPlacements", "designNotes",
        "totalQuantity", "sizeColorMatrix", "createdAt"
      ) VALUES (
        ${itemId}, ${reqId}, ${it.apparelType}, ${it.productId}, ${it.fabric}, ${it.gsm},
        ${it.printingMethod}, ${it.printingPlacements}, ${it.designNotes},
        ${it.totalQuantity}, ${JSON.stringify(it.sizeColorMatrix)}::jsonb, NOW()
      )
    `;
  }

  const artworksList = Array.isArray(b.artworks) ? b.artworks : [];
  for (const a of artworksList as Array<Record<string, any>>) {
    const artId = `ba_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await sql`
      INSERT INTO public."BulkOrderArtwork" (
        id, "requestId", placement, label, "fileUrl", "fileKey",
        "fileName", "fileType", "fileSize", "printSize", "dimensionsMm",
        notes, status, "createdAt"
      ) VALUES (
        ${artId}, ${reqId},
        ${String(a.placement || 'front')},
        ${typeof a.label === 'string' ? a.label : null},
        ${String(a.fileUrl || '')},
        ${typeof a.fileKey === 'string' ? a.fileKey : null},
        ${String(a.fileName || 'artwork.png')},
        ${String(a.fileType || 'image/png')},
        ${typeof a.fileSize === 'number' ? Math.round(a.fileSize) : null},
        ${typeof a.printSize === 'string' ? a.printSize : null},
        ${typeof a.dimensionsMm === 'string' ? a.dimensionsMm : null},
        ${typeof a.notes === 'string' ? a.notes : null},
        'received',
        NOW()
      )
    `;
  }

  const histId = `bh_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await sql`
    INSERT INTO public."BulkOrderStatusHistory" (
      id, "requestId", "oldStatus", "newStatus", "changedBy", note, "createdAt"
    ) VALUES (
      ${histId}, ${reqId}, ${null}, 'new',
      ${String(b.contactName || 'Customer')},
      'Bulk order request submitted',
      NOW()
    )
  `;

  return {
    id: reqId,
    requestNumber: input.requestCode,
    totalQuantity: computedTotalQty,
  };
}

export async function listPgBulkOrdersForAdmin() {
  const sql = getPostgresSql();
  if (!sql) return null;

  const orders = await sql<any[]>`
    SELECT * FROM public."BulkOrderRequest"
    ORDER BY "createdAt" DESC
  `;
  if (orders.length === 0) return [];

  const reqIds = orders.map((o) => String(o.id));
  const [quotes, items] = await Promise.all([
    sql<any[]>`
      SELECT "requestId", version, total, status
      FROM public."BulkOrderQuote"
      WHERE "requestId" = ANY(${reqIds})
      ORDER BY version DESC
    `,
    sql<any[]>`
      SELECT "requestId", "apparelType"
      FROM public."BulkOrderItem"
      WHERE "requestId" = ANY(${reqIds})
    `,
  ]);

  const latestQuoteByReq = new Map<string, { total: number; version: number }>();
  for (const q of quotes) {
    const rid = String(q.requestId);
    if (!latestQuoteByReq.has(rid)) {
      latestQuoteByReq.set(rid, {
        total: Number(q.total || 0),
        version: Number(q.version || 1),
      });
    }
  }

  const apparelSummaryByReq = new Map<string, string[]>();
  for (const it of items) {
    const rid = String(it.requestId);
    const list = apparelSummaryByReq.get(rid) || [];
    const label = String(it.apparelType || '').trim();
    if (label && !list.includes(label)) list.push(label);
    apparelSummaryByReq.set(rid, list);
  }

  return orders.map((row) => {
    const base = hydrateBulkRequestRow(row);
    const latestQuote = latestQuoteByReq.get(base.id) || null;
    const types = apparelSummaryByReq.get(base.id) || [];
    return {
      ...base,
      apparelTypesSummary:
        types.length > 0 ? types.join(', ') : base.orderType || 'Custom Apparel',
      latestQuoteTotal: latestQuote ? latestQuote.total : null,
      latestQuoteVersion: latestQuote ? latestQuote.version : null,
    };
  });
}

export async function listPgBulkOrdersForCustomer(
  pgUserId: string | null,
  email: string | null,
) {
  const sql = getPostgresSql();
  if (!sql) return null;
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!pgUserId && !cleanEmail) return [];

  const rows =
    pgUserId && cleanEmail
      ? await sql<any[]>`
          SELECT * FROM public."BulkOrderRequest"
          WHERE "userId" = ${pgUserId} OR LOWER(email) = ${cleanEmail}
          ORDER BY "createdAt" DESC
          LIMIT 100
        `
      : pgUserId
        ? await sql<any[]>`
            SELECT * FROM public."BulkOrderRequest"
            WHERE "userId" = ${pgUserId}
            ORDER BY "createdAt" DESC
            LIMIT 100
          `
        : await sql<any[]>`
            SELECT * FROM public."BulkOrderRequest"
            WHERE LOWER(email) = ${cleanEmail}
            ORDER BY "createdAt" DESC
            LIMIT 100
          `;

  return rows.map((row) => ({
    ...hydrateBulkRequestRow(row),
    estimatedTotal: Number(row.estimatedQuantity || row.totalQuantity || 0),
  }));
}

export async function findPgBulkOrderByIdentifier(idOrCode: string) {
  const sql = getPostgresSql();
  if (!sql) return null;

  const key = idOrCode.trim();
  const rows = await sql<any[]>`
    SELECT * FROM public."BulkOrderRequest"
    WHERE id = ${key} OR LOWER("requestNumber") = LOWER(${key})
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;

  const reqId = String(row.id);
  const [itemsRaw, artworks, quotesRaw, statusHistory, messages, emailEvents] = await Promise.all([
    sql<any[]>`SELECT * FROM public."BulkOrderItem" WHERE "requestId" = ${reqId} ORDER BY "createdAt" ASC`,
    sql<any[]>`SELECT * FROM public."BulkOrderArtwork" WHERE "requestId" = ${reqId} ORDER BY "createdAt" ASC`,
    sql<any[]>`SELECT * FROM public."BulkOrderQuote" WHERE "requestId" = ${reqId} ORDER BY version DESC`,
    sql<any[]>`SELECT * FROM public."BulkOrderStatusHistory" WHERE "requestId" = ${reqId} ORDER BY "createdAt" DESC`,
    sql<any[]>`SELECT * FROM public."BulkOrderMessage" WHERE "requestId" = ${reqId} ORDER BY "createdAt" ASC`,
    sql<any[]>`SELECT * FROM public."EmailEvent" WHERE "requestId" = ${reqId} ORDER BY "createdAt" DESC`,
  ]);

  const items = itemsRaw.map((it) => {
    const matrix = parseJsonField<any[]>(it.sizeColorMatrix, []);
    const colorRows = normalizeColorRows(matrix);
    return {
      ...it,
      id: String(it.id),
      notes: it.designNotes ? String(it.designNotes) : '',
      sizeColorMatrix: matrix,
      colorRows,
      totalQuantity: Number(it.totalQuantity || 0) || computeMatrixTotal(matrix),
    };
  });

  const quotes = quotesRaw.map((q) => ({
    ...q,
    id: String(q.id),
    version: Number(q.version || 1),
    garmentPrice: Number(q.garmentPrice || 0),
    printingPrice: Number(q.printingPrice || 0),
    setupFee: Number(q.setupFee || 0),
    packagingFee: Number(q.packagingFee || 0),
    shippingFee: Number(q.shippingFee || 0),
    urgencyFee: Number(q.urgencyFee || 0),
    otherFees: Number(q.otherFees || 0),
    subtotal: Number(q.subtotal || 0),
    discount: Number(q.discount || 0),
    tax: Number(q.tax || 0),
    total: Number(q.total || 0),
  }));

  return {
    ...hydrateBulkRequestRow(row),
    items,
    artworks,
    quotes,
    statusHistory,
    messages,
    emailEvents,
  };
}

export async function updatePgBulkOrderStatusOrNotes(
  idOrCode: string,
  status: string | undefined,
  adminNotes: string | undefined,
  changedBy: string,
) {
  const sql = getPostgresSql();
  if (!sql) return null;

  const existing = await findPgBulkOrderByIdentifier(idOrCode);
  if (!existing) return null;

  const nextStatus = status !== undefined ? status.trim() : existing.status;
  const nextNotes = adminNotes !== undefined ? adminNotes : existing.adminNotes;

  await sql`
    UPDATE public."BulkOrderRequest"
    SET status = ${nextStatus},
        "adminNotes" = ${nextNotes},
        "updatedAt" = NOW()
    WHERE id = ${existing.id}
  `;

  if (status !== undefined && status !== existing.status) {
    const histId = `bh_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await sql`
      INSERT INTO public."BulkOrderStatusHistory" (
        id, "requestId", "oldStatus", "newStatus", "changedBy", note, "createdAt"
      ) VALUES (
        ${histId}, ${existing.id}, ${existing.status}, ${nextStatus},
        ${changedBy}, ${`Status updated to ${nextStatus}`}, NOW()
      )
    `;
  }

  return existing;
}

export async function createPgBulkQuote(
  idOrCode: string,
  staffName: string,
  b: Record<string, any>,
) {
  const sql = getPostgresSql();
  if (!sql) return null;

  const existing = await findPgBulkOrderByIdentifier(idOrCode);
  if (!existing) return null;

  const latestVersion = Number(existing.quotes?.[0]?.version || 0);
  const version = latestVersion + 1;

  const garmentPrice = Math.round(Number(b.garmentPrice || 0));
  const printingPrice = Math.round(Number(b.printingPrice || 0));
  const setupFee = Math.round(Number(b.setupFee || 0));
  const packagingFee = Math.round(Number(b.packagingFee || 0));
  const shippingFee = Math.round(Number(b.shippingFee || 0));
  const urgencyFee = Math.round(Number(b.urgencyFee || 0));
  const otherFees = Math.round(Number(b.otherFees || 0));
  const discount = Math.round(Number(b.discount || 0));
  const tax = Math.round(Number(b.tax || 0));

  const computedSubtotal =
    garmentPrice +
    printingPrice +
    setupFee +
    packagingFee +
    shippingFee +
    urgencyFee +
    otherFees;
  const subtotal =
    Number(b.subtotal || 0) > 0 ? Math.round(Number(b.subtotal)) : computedSubtotal;
  const total =
    Number(b.total || 0) > 0
      ? Math.round(Number(b.total))
      : Math.max(0, subtotal - discount + tax);

  const expiresDays = Math.max(1, Number(b.expiresDays || 14));
  const expiresAt = new Date(Date.now() + expiresDays * 86400 * 1000);

  const quoteId = `bq_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const [quote] = await sql<any[]>`
    INSERT INTO public."BulkOrderQuote" (
      id, "requestId", version, status, "garmentPrice", "printingPrice",
      "setupFee", "packagingFee", "shippingFee", "urgencyFee", "otherFees",
      subtotal, discount, tax, total, currency, notes, "expiresAt",
      "createdAt", "updatedAt"
    ) VALUES (
      ${quoteId}, ${existing.id}, ${version}, 'sent',
      ${garmentPrice}, ${printingPrice}, ${setupFee}, ${packagingFee},
      ${shippingFee}, ${urgencyFee}, ${otherFees},
      ${subtotal}, ${discount}, ${tax}, ${total}, 'INR',
      ${String(b.notes || '')}, ${expiresAt}, NOW(), NOW()
    )
    RETURNING *
  `;

  await sql`
    UPDATE public."BulkOrderRequest"
    SET status = 'quote_sent', "updatedAt" = NOW()
    WHERE id = ${existing.id}
  `;

  const histId = `bh_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await sql`
    INSERT INTO public."BulkOrderStatusHistory" (
      id, "requestId", "oldStatus", "newStatus", "changedBy", note, "createdAt"
    ) VALUES (
      ${histId}, ${existing.id}, ${existing.status}, 'quote_sent',
      ${staffName}, ${`Quote v${version} generated for ₹${total.toLocaleString('en-IN')}`}, NOW()
    )
  `;

  return { request: existing, quote };
}

export async function applyPgBulkCustomerAction(
  idOrCode: string,
  action: 'accept_quote' | 'request_changes',
  actorName: string,
  notes?: string,
) {
  const sql = getPostgresSql();
  if (!sql) return null;

  const existing = await findPgBulkOrderByIdentifier(idOrCode);
  if (!existing) return { error: 'not_found' as const };

  if (action === 'accept_quote') {
    const latestQuote = existing.quotes?.[0];
    if (!latestQuote) {
      return { error: 'no_quote' as const };
    }

    await sql`
      UPDATE public."BulkOrderQuote"
      SET status = 'accepted', "acceptedAt" = NOW(), "updatedAt" = NOW()
      WHERE id = ${latestQuote.id}
    `;
    await sql`
      UPDATE public."BulkOrderRequest"
      SET status = 'approved', "updatedAt" = NOW()
      WHERE id = ${existing.id}
    `;
    const histId = `bh_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await sql`
      INSERT INTO public."BulkOrderStatusHistory" (
        id, "requestId", "oldStatus", "newStatus", "changedBy", note, "createdAt"
      ) VALUES (
        ${histId}, ${existing.id}, ${existing.status}, 'approved',
        ${actorName}, ${`Customer accepted Quote v${latestQuote.version} (₹${latestQuote.total})`}, NOW()
      )
    `;
    return { ok: true as const, quote: latestQuote, request: existing };
  }

  const note = notes?.trim() || 'Customer requested revisions to the quote.';
  await sql`
    UPDATE public."BulkOrderRequest"
    SET status = 'under_review', "updatedAt" = NOW()
    WHERE id = ${existing.id}
  `;
  const histId = `bh_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await sql`
    INSERT INTO public."BulkOrderStatusHistory" (
      id, "requestId", "oldStatus", "newStatus", "changedBy", note, "createdAt"
    ) VALUES (
      ${histId}, ${existing.id}, ${existing.status}, 'under_review',
      ${actorName}, ${`Revision requested: ${note}`}, NOW()
    )
  `;
  const msgId = `bm_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await sql`
    INSERT INTO public."BulkOrderMessage" (
      id, "requestId", sender, "senderName", message, "createdAt"
    ) VALUES (
      ${msgId}, ${existing.id}, 'customer', ${actorName}, ${`Revision Requested:\n${note}`}, NOW()
    )
  `;
  return { ok: true as const, request: existing };
}

export async function addPgBulkMessage(
  idOrCode: string,
  sender: 'admin' | 'customer',
  senderName: string,
  message: string,
) {
  const sql = getPostgresSql();
  if (!sql) return null;

  const existing = await findPgBulkOrderByIdentifier(idOrCode);
  if (!existing) return null;

  const msgId = `bm_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const [created] = await sql<any[]>`
    INSERT INTO public."BulkOrderMessage" (
      id, "requestId", sender, "senderName", message, "createdAt"
    ) VALUES (
      ${msgId}, ${existing.id}, ${sender}, ${senderName}, ${message}, NOW()
    )
    RETURNING *
  `;
  return created;
}

export async function setPgBulkQuoteGatewayOrder(
  quoteId: string,
  gatewayOrderId: string,
) {
  const sql = getPostgresSql();
  if (!sql) return;
  await sql`
    UPDATE public."BulkOrderQuote"
    SET "paymentGatewayOrderId" = ${gatewayOrderId}, "updatedAt" = NOW()
    WHERE id = ${quoteId}
  `;
}

export async function markPgBulkOrderPaid(
  idOrCode: string,
  gatewayOrderId: string,
  gatewayPaymentId: string | null,
) {
  const sql = getPostgresSql();
  if (!sql) return null;

  const existing = await findPgBulkOrderByIdentifier(idOrCode);
  if (!existing) return null;
  if (existing.status === 'paid' || existing.status === 'production' || existing.status === 'completed') {
    return existing;
  }

  const targetQuote =
    existing.quotes?.find((q: any) => q.paymentGatewayOrderId === gatewayOrderId) ||
    existing.quotes?.[0];

  if (targetQuote) {
    await sql`
      UPDATE public."BulkOrderQuote"
      SET status = 'paid',
          "paidAt" = COALESCE("paidAt", NOW()),
          "paymentGatewayOrderId" = COALESCE("paymentGatewayOrderId", ${gatewayOrderId}),
          "paymentGatewayPaymentId" = COALESCE(${gatewayPaymentId}, "paymentGatewayPaymentId"),
          "updatedAt" = NOW()
      WHERE id = ${targetQuote.id}
    `;
  }

  await sql`
    UPDATE public."BulkOrderRequest"
    SET status = 'paid', "updatedAt" = NOW()
    WHERE id = ${existing.id}
  `;

  const histId = `bh_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await sql`
    INSERT INTO public."BulkOrderStatusHistory" (
      id, "requestId", "oldStatus", "newStatus", "changedBy", note, "createdAt"
    ) VALUES (
      ${histId}, ${existing.id}, ${existing.status}, 'paid',
      'Cashfree Payment', ${`Payment received (${gatewayPaymentId || gatewayOrderId})`}, NOW()
    )
  `;

  return existing;
}
