import { and, eq } from 'drizzle-orm';
import { db } from '../db';
import { cartItems, carts } from '../db/schema';
import { calculateShippingFee } from '../../../src/lib/shipping';

export interface AddToCartInput {
  sessionId: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantName: string;
  size: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
  customization?: Record<string, unknown> | null;
}

export async function getOrCreateCart(sessionId: string) {
  const existing = await db
    .select()
    .from(carts)
    .where(eq(carts.sessionId, sessionId))
    .limit(1);

  if (existing[0]) return existing[0];

  const inserted = await db
    .insert(carts)
    .values({ sessionId })
    .returning();

  return inserted[0];
}

export async function getCartWithItems(sessionId: string) {
  const cart = await getOrCreateCart(sessionId);
  const items = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id));

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingFee = calculateShippingFee(subtotal, items.length > 0);

  return {
    cartId: cart.id,
    sessionId: cart.sessionId,
    items,
    itemCount,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
  };
}

export async function addItemToCart(input: AddToCartInput) {
  const cart = await getOrCreateCart(input.sessionId);

  // Customized items get their own line item rather than merging blindly
  const hasCustomization = Boolean(input.customization && Object.keys(input.customization).length > 0);

  if (!hasCustomization) {
    const existing = await db
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.cartId, cart.id),
          eq(cartItems.productId, input.productId),
          eq(cartItems.variantId, input.variantId),
          eq(cartItems.size, input.size),
        ),
      )
      .limit(1);

    if (existing[0] && !existing[0].customization) {
      await db
        .update(cartItems)
        .set({ quantity: existing[0].quantity + input.quantity })
        .where(eq(cartItems.id, existing[0].id));
      return getCartWithItems(input.sessionId);
    }
  }

  await db.insert(cartItems).values({
    cartId: cart.id,
    productId: input.productId,
    productSlug: input.productSlug,
    productName: input.productName,
    variantId: input.variantId,
    variantName: input.variantName,
    size: input.size,
    unitPrice: input.unitPrice,
    quantity: input.quantity,
    imageUrl: input.imageUrl,
    customization: input.customization ?? null,
  });

  return getCartWithItems(input.sessionId);
}

export async function updateCartItemQuantity(
  sessionId: string,
  itemId: number,
  quantity: number,
) {
  const cart = await getOrCreateCart(sessionId);

  if (quantity <= 0) {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
  } else {
    await db
      .update(cartItems)
      .set({ quantity })
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
  }

  return getCartWithItems(sessionId);
}

export async function removeCartItem(sessionId: string, itemId: number) {
  const cart = await getOrCreateCart(sessionId);
  await db
    .delete(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));

  return getCartWithItems(sessionId);
}

export async function clearCart(sessionId: string) {
  const cart = await getOrCreateCart(sessionId);
  await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  return getCartWithItems(sessionId);
}
