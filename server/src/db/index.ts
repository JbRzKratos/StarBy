import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import * as schema from './schema';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const dataDir = resolve(process.cwd(), 'data', 'pglite');
mkdirSync(dataDir, { recursive: true });

export const client = new PGlite(dataDir);
export const db = drizzle(client, { schema });

let initialized = false;

/**
 * Ensures all PGlite tables exist on startup without requiring manual migration steps.
 */
export async function ensureDatabaseReady() {
  if (initialized) return;

  await client.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT DEFAULT '' NOT NULL,
      phone TEXT DEFAULT '' NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT DEFAULT 'Home' NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      street TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      zip TEXT NOT NULL,
      country TEXT DEFAULT 'India' NOT NULL,
      is_default BOOLEAN DEFAULT FALSE NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id SERIAL PRIMARY KEY,
      session_id TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_designs (
      id SERIAL PRIMARY KEY,
      session_id TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      product_id TEXT NOT NULL,
      garment_type TEXT DEFAULT 'regular-t-shirt' NOT NULL,
      preview_url TEXT DEFAULT '' NOT NULL,
      config_data JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS carts (
      id SERIAL PRIMARY KEY,
      session_id TEXT NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id SERIAL PRIMARY KEY,
      cart_id INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_slug TEXT NOT NULL,
      product_name TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      variant_name TEXT NOT NULL,
      size TEXT DEFAULT 'Standard' NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1 NOT NULL,
      image_url TEXT DEFAULT '' NOT NULL,
      customization JSONB,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
    ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS customization JSONB;

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      public_order_id TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address JSONB NOT NULL,
      coupon_code TEXT,
      discount INTEGER DEFAULT 0 NOT NULL,
      subtotal INTEGER NOT NULL,
      shipping_fee INTEGER DEFAULT 0 NOT NULL,
      total INTEGER NOT NULL,
      currency TEXT DEFAULT 'INR' NOT NULL,
      payment_provider TEXT DEFAULT 'cashfree' NOT NULL,
      payment_status TEXT DEFAULT 'pending' NOT NULL,
      order_status TEXT DEFAULT 'pending_payment' NOT NULL,
      cf_order_id TEXT,
      payment_session_id TEXT,
      cf_payment_id TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount INTEGER DEFAULT 0 NOT NULL;

    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_slug TEXT NOT NULL,
      product_name TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      variant_name TEXT NOT NULL,
      size TEXT DEFAULT 'Standard' NOT NULL,
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      image_url TEXT DEFAULT '' NOT NULL,
      customization JSONB
    );
    ALTER TABLE order_items ADD COLUMN IF NOT EXISTS customization JSONB;

    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      product_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      verified BOOLEAN DEFAULT FALSE NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_submissions (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bulk_order_requests (
      id SERIAL PRIMARY KEY,
      request_code TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      contact_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      organization TEXT DEFAULT '' NOT NULL,
      event_type TEXT DEFAULT 'Corporate / Team' NOT NULL,
      notes TEXT DEFAULT '' NOT NULL,
      items JSONB NOT NULL,
      estimated_total INTEGER DEFAULT 0 NOT NULL,
      status TEXT DEFAULT 'submitted' NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_walls (
      id SERIAL PRIMARY KEY,
      share_id TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      title TEXT DEFAULT 'My Wall Composition' NOT NULL,
      layout_id TEXT NOT NULL,
      slots_data JSONB NOT NULL,
      preview_image_url TEXT DEFAULT '' NOT NULL,
      total_price INTEGER DEFAULT 0 NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_magazines (
      id SERIAL PRIMARY KEY,
      magazine_id TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      template_id TEXT NOT NULL,
      title TEXT DEFAULT 'Untitled Publication' NOT NULL,
      pages_data JSONB NOT NULL,
      spec_data JSONB NOT NULL,
      thumbnail_url TEXT DEFAULT '' NOT NULL,
      pdf_url TEXT DEFAULT '' NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS uploaded_assets (
      id SERIAL PRIMARY KEY,
      asset_id TEXT NOT NULL UNIQUE,
      session_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      data_url TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clothing_curated_placements (
      key TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
  `);

  initialized = true;
}
