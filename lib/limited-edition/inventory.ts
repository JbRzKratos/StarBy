import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getCashfreeOrderPayments, getCashfreeOrderStatus } from '@/lib/cashfree';
import { editionState } from './shared';

export class EditionCheckoutError extends Error {}

export interface EditionLine {
  editionId: string;
  stockId: string;
  quantity: number;
  price: number;
}

/** All stock changes and the local order commit together before a payment session can be issued. */
export async function reserveEditionOrder(
  lines: EditionLine[],
  expiresAt: Date,
  createOrder: (tx: Prisma.TransactionClient) => Promise<{ id: string }>,
) {
  const editionIds = Array.from(new Set(lines.map((line) => line.editionId))).sort();
  const grouped = new Map<string, EditionLine>();
  for (const line of lines) {
    const previous = grouped.get(line.stockId);
    grouped.set(line.stockId, { ...line, quantity: (previous?.quantity ?? 0) + line.quantity });
  }
  const requests = Array.from(grouped.values()).sort((a, b) => a.stockId.localeCompare(b.stockId));
  if (requests.some((request) => request.quantity > 99_999)) {
    throw new EditionCheckoutError('The requested quantity exceeds the stock limit for this option.');
  }

  return prisma.$transaction(async (tx) => {
    const editions = await tx.$queryRaw<
      Array<{ id: string; enabled: boolean; startsAt: Date | null; endsAt: Date | null }>
    >`
      SELECT id, enabled, "startsAt", "endsAt" FROM "LimitedEdition"
      WHERE id IN (${Prisma.join(editionIds)}) ORDER BY id FOR UPDATE`;
    if (
      editions.length !== editionIds.length ||
      editions.some((edition) => editionState(edition) !== 'live')
    ) {
      throw new EditionCheckoutError(
        'This limited edition is not currently on sale. Refresh the drop page for its latest status.',
      );
    }
    for (const { stockId, editionId, quantity, price } of requests) {
      const result = await tx.limitedEditionStock.updateMany({
        where: { id: stockId, editionId, listed: true, price, available: { gte: quantity } },
        data: { available: { decrement: quantity } },
      });
      if (result.count !== 1) {
        throw new EditionCheckoutError(
          'Stock or price changed for a limited edition option. Refresh the drop page before trying again.',
        );
      }
    }
    const order = await createOrder(tx);
    await tx.limitedEditionReservation.createMany({
      data: requests.map(({ stockId, quantity }) => ({
        orderId: order.id,
        stockId,
        quantity,
        expiresAt,
        checkAfter: expiresAt,
      })),
    });
    return order.id;
  });
}

export async function markEditionPaymentIssued(orderId: string, expiresAt: Date) {
  const now = new Date();
  const result = await prisma.limitedEditionReservation.updateMany({
    where: { orderId, expiresAt: { gt: now }, checkAfter: expiresAt, releasedAt: null },
    data: { issuedAt: now },
  });
  if (result.count === 0)
    throw new EditionCheckoutError('The stock hold expired. Please retry checkout.');
}

/** Only call for a session that was never delivered or a confirmed terminal unpaid payment. */
export async function releaseEditionOrder(orderId: string) {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: { not: 'paid' } },
      data: { paymentStatus: 'failed', status: 'cancelled' },
    });
    if (!order.count) return;
    const reservations = await tx.limitedEditionReservation.findMany({
      where: { orderId, releasedAt: null },
      orderBy: { stockId: 'asc' },
    });
    for (const reservation of reservations) {
      const claimed = await tx.limitedEditionReservation.updateMany({
        where: { id: reservation.id, releasedAt: null },
        data: { releasedAt: new Date() },
      });
      if (claimed.count)
        await tx.limitedEditionStock.update({
          where: { id: reservation.stockId },
          data: { available: { increment: reservation.quantity } },
        });
    }
  });
}

const TERMINAL_FAILURES = new Set(['FAILED', 'USER_DROPPED', 'CANCELLED', 'VOID']);

export async function reconcileEditionReservations(editionIds: string[]) {
  const now = new Date();
  const due = await prisma.limitedEditionReservation.findMany({
    where: {
      checkAfter: { lte: now },
      releasedAt: null,
      stock: { editionId: { in: editionIds } },
      order: { paymentStatus: { not: 'paid' } },
    },
    distinct: ['orderId'],
    orderBy: { checkAfter: 'asc' },
    take: 8,
    select: { orderId: true, order: { select: { paymentGatewayOrderId: true } } },
  });
  await Promise.all(
    due.map(async (reservation) => {
      try {
        const claimed = await prisma.limitedEditionReservation.updateMany({
          where: { orderId: reservation.orderId, releasedAt: null, checkAfter: { lte: now } },
          data: { checkAfter: new Date(now.getTime() + 60_000) },
        });
        if (!claimed.count) return;
        const current = await prisma.limitedEditionReservation.findFirst({
          where: { orderId: reservation.orderId, releasedAt: null },
          select: { issuedAt: true },
        });
        if (!current) return;
        if (!current.issuedAt) {
          await releaseEditionOrder(reservation.orderId);
          return;
        }
        const gatewayId = reservation.order.paymentGatewayOrderId;
        if (!gatewayId) return;
        const signal = AbortSignal.timeout(5000);
        const status = await getCashfreeOrderStatus(gatewayId, signal);
        if (status.order_status !== 'EXPIRED' && status.order_status !== 'TERMINATED') return;
        const attempts = await getCashfreeOrderPayments(gatewayId, { strict: true, signal });
        if (attempts.every((payment) => TERMINAL_FAILURES.has(payment.payment_status))) {
          await releaseEditionOrder(reservation.orderId);
        }
      } catch (error) {
        console.warn('Limited edition stock check deferred', error);
      }
    }),
  );
}
