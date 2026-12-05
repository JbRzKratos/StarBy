import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import {
  addItemToCart,
  clearCart,
  getCartWithItems,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/cart';

export const cartRouter = new Hono();

const getSessionId = (c: { req: { header: (name: string) => string | undefined; query: (name: string) => string | undefined } }) => {
  return (
    c.req.header('x-cart-session') ||
    c.req.query('sessionId') ||
    'guest-default'
  );
};

cartRouter.get('/', async (c) => {
  const sessionId = getSessionId(c);
  const cart = await getCartWithItems(sessionId);
  return c.json(cart);
});

const addSchema = z.object({
  productId: z.string().min(1),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  variantId: z.string().min(1),
  variantName: z.string().min(1),
  size: z.string().default('Standard'),
  unitPrice: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20).default(1),
  imageUrl: z.string().default(''),
  customization: z.record(z.unknown()).nullable().optional(),
});

cartRouter.post('/items', zValidator('json', addSchema), async (c) => {
  const sessionId = getSessionId(c);
  const body = c.req.valid('json');
  const cart = await addItemToCart({ sessionId, ...body });
  return c.json(cart, 201);
});

const updateSchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

cartRouter.patch('/items/:id', zValidator('json', updateSchema), async (c) => {
  const sessionId = getSessionId(c);
  const itemId = Number(c.req.param('id'));
  if (!Number.isFinite(itemId)) {
    return c.json({ error: 'Invalid item id' }, 400);
  }
  const { quantity } = c.req.valid('json');
  const cart = await updateCartItemQuantity(sessionId, itemId, quantity);
  return c.json(cart);
});

cartRouter.delete('/items/:id', async (c) => {
  const sessionId = getSessionId(c);
  const itemId = Number(c.req.param('id'));
  if (!Number.isFinite(itemId)) {
    return c.json({ error: 'Invalid item id' }, 400);
  }
  const cart = await removeCartItem(sessionId, itemId);
  return c.json(cart);
});

cartRouter.delete('/', async (c) => {
  const sessionId = getSessionId(c);
  const cart = await clearCart(sessionId);
  return c.json(cart);
});
