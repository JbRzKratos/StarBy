import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { ensureDatabaseReady } from './db';
import { healthRouter } from './routes/health';
import { publicConfigRouter } from './routes/publicConfig';
import { productsRouter } from './routes/products';
import { cartRouter } from './routes/cart';
import { checkoutRouter } from './routes/checkout';
import { contactRouter } from './routes/contact';
import { authRouter } from './routes/auth';
import { accountRouter } from './routes/account';
import { reviewsRouter } from './routes/reviews';
import { bulkOrdersRouter } from './routes/bulkOrders';
import { studiosRouter } from './routes/studios';
import { adminRouter } from './routes/admin';
import { ordersPdfRouter } from './routes/ordersPdf';
import { webhooksRouter } from './routes/webhooks';
import { cronRouter } from './routes/cron';
import { diagnosticsRouter } from './routes/diagnostics';
import { limitedEditionRouter } from './routes/limitedEdition';
import { liveStudiosRouter } from './routes/liveStudios';
import { adminPostgresExtensionsMiddleware } from './services/admin-postgres-extensions';

export function createApp() {
  const app = new Hono();

  app.use('*', logger());
  app.use(
    '/api/*',
    cors({
      origin: (origin) => origin || '*',
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'x-cart-session', 'Authorization', 'Cache-Control', 'Pragma', 'X-Requested-With'],
    }),
  );

  // Ensure local PGlite fallback schema is ready for routes that use it
  app.use('/api/*', async (c, next) => {
    if (c.req.path !== '/api/health' && c.req.path !== '/api/config/public') {
      await ensureDatabaseReady().catch((err) => {
        console.warn('[DB] PGlite fallback init warning:', err instanceof Error ? err.message : err);
      });
    }
    await next();
  });

  app.route('/api/health', healthRouter);
  app.route('/api/config', publicConfigRouter);
  app.route('/api', productsRouter);
  app.route('/api/cart', cartRouter);
  app.route('/api', checkoutRouter);
  app.route('/api', contactRouter);
  app.route('/api/auth', authRouter);
  app.route('/api', accountRouter);
  app.route('/api', reviewsRouter);
  app.route('/api/bulk-orders', bulkOrdersRouter);
  app.route('/api', liveStudiosRouter);
  app.route('/api', studiosRouter);
  app.use('/api/admin/*', adminPostgresExtensionsMiddleware);
  app.route('/api/admin', adminRouter);
  app.route('/api', ordersPdfRouter);
  app.route('/api/webhooks', webhooksRouter);
  app.route('/api/cron', cronRouter);
  app.route('/api/diagnostics', diagnosticsRouter);
  app.route('/api/limited-edition', limitedEditionRouter);

  app.onError((err, c) => {
    console.error('[API Error]', err);
    return c.json({ ok: false, error: err.message || 'Internal server error' }, 500);
  });

  return app;
}

export const app = createApp();
