import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import postgres from 'postgres';
import * as schema from './schema';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { sql } from 'drizzle-orm';
import { appConfig } from '../config/env';
import categoriesSeed from '../../../src/data/categories.json';
import productsSeed from '../../../src/data/products.json';
import wallLayoutsSeed from '../../../src/data/wall-studio/layouts.json';

export type PostgresSql = ReturnType<typeof postgres>;
let pgSql: PostgresSql | null = null;

function sanitizePostgresUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const prismaParam of ['pgbouncer', 'connection_limit', 'pool_timeout', 'schema']) {
      parsed.searchParams.delete(prismaParam);
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function resetPostgresSql(): void {
  const stale = pgSql;
  pgSql = null;
  if (stale) {
    void stale.end({ timeout: 1 }).catch(() => {});
  }
}

/**
 * Returns the shared Supabase Postgres pool when `DATABASE_URL` is configured,
 * or `null` when running offline with local PGlite only.
 */
export function getPostgresSql(): PostgresSql | null {
  if (!appConfig.databaseUrl) return null;
  if (!pgSql) {
    const cleanUrl = sanitizePostgresUrl(appConfig.databaseUrl);
    pgSql = postgres(cleanUrl, {
      prepare: false,
      fetch_types: false,
      ssl: 'require',
      max: 10,
      max_pipeline: 1,
      onread: false,
      idle_timeout: 15,
      max_lifetime: 60,
      keep_alive: 20,
      connect_timeout: 8,
      query_timeout: 10,
      queue_timeout: 8,
    });
  }
  return pgSql;
}

const dataDir = resolve(process.cwd(), 'data', 'pglite');
mkdirSync(dataDir, { recursive: true });
const stalePidFile = resolve(dataDir, 'postmaster.pid');
if (existsSync(stalePidFile)) {
  try {
    unlinkSync(stalePidFile);
  } catch {
    // Ignore if locked by active local process
  }
}

export const client = new PGlite(dataDir);
export const db = drizzle(client, { schema });

let initialized = false;
let initPromise: Promise<void> | null = null;

/**
 * Ensures all PGlite tables exist on startup without requiring manual migration steps.
 */
export async function ensureDatabaseReady() {
  if (initialized) return;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {

  await client.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT DEFAULT '' NOT NULL,
      phone TEXT DEFAULT '' NOT NULL,
      role TEXT DEFAULT 'CUSTOMER' NOT NULL,
      notes TEXT DEFAULT '' NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'CUSTOMER' NOT NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '' NOT NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS visit_count INTEGER DEFAULT 0 NOT NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS login_count INTEGER DEFAULT 0 NOT NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS last_visited_at TIMESTAMP;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'email' NOT NULL;
    UPDATE users SET role = 'ADMIN' WHERE LOWER(email) = 'gokul30sep@gmail.com' AND role <> 'ADMIN';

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
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_method TEXT DEFAULT 'standard' NOT NULL;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS internal_notes TEXT DEFAULT '' NOT NULL;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS carrier TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_url TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS tax INTEGER DEFAULT 0 NOT NULL;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_number TEXT;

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
      phone TEXT DEFAULT '' NOT NULL,
      company TEXT DEFAULT '' NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'new' NOT NULL,
      email_status TEXT DEFAULT 'sent' NOT NULL,
      email_error TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '' NOT NULL;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS company TEXT DEFAULT '' NOT NULL;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'new' NOT NULL;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS email_status TEXT DEFAULT 'sent' NOT NULL;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS email_error TEXT;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS admin_email_sent BOOLEAN DEFAULT FALSE NOT NULL;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS customer_email_sent BOOLEAN DEFAULT FALSE NOT NULL;
    ALTER TABLE contact_submissions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW() NOT NULL;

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
      admin_notes TEXT DEFAULT '' NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS admin_notes TEXT DEFAULT '' NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS admin_email_sent BOOLEAN DEFAULT FALSE NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS customer_email_sent BOOLEAN DEFAULT FALSE NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS company_name TEXT DEFAULT '' NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS event_name TEXT DEFAULT '' NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS order_type TEXT DEFAULT 'custom' NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS total_quantity INTEGER DEFAULT 0 NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS required_delivery_date TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS event_date TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN DEFAULT FALSE NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS shipping_method TEXT DEFAULT 'delivery' NOT NULL;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS shipping_address JSONB;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS packaging_preference TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS packaging_notes TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS custom_label_option TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS custom_label_notes TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS contact_preference TEXT;
    ALTER TABLE bulk_order_requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW() NOT NULL;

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

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      tagline TEXT DEFAULT '' NOT NULL,
      product_count INTEGER DEFAULT 0 NOT NULL,
      featured BOOLEAN DEFAULT FALSE NOT NULL,
      gradient TEXT DEFAULT 'from-zinc-700 to-zinc-900' NOT NULL,
      image TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT DEFAULT '' NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      category_slug TEXT NOT NULL,
      base_price INTEGER DEFAULT 0 NOT NULL,
      customizable BOOLEAN DEFAULT FALSE NOT NULL,
      tags JSONB DEFAULT '[]'::jsonb NOT NULL,
      featured BOOLEAN DEFAULT FALSE NOT NULL,
      sizes JSONB DEFAULT '[]'::jsonb NOT NULL,
      size_prices JSONB,
      size_stock JSONB,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      color TEXT DEFAULT 'Default' NOT NULL,
      color_hex TEXT DEFAULT '#0E0E0F' NOT NULL,
      price INTEGER DEFAULT 0 NOT NULL,
      images JSONB DEFAULT '[]'::jsonb NOT NULL,
      in_stock BOOLEAN DEFAULT TRUE NOT NULL,
      reorder_threshold INTEGER DEFAULT 5 NOT NULL,
      stock_quantity INTEGER DEFAULT 100 NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      old_status TEXT,
      new_status TEXT NOT NULL,
      changed_by TEXT,
      note TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bulk_order_quotes (
      id SERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES bulk_order_requests(id) ON DELETE CASCADE,
      version INTEGER DEFAULT 1 NOT NULL,
      status TEXT DEFAULT 'sent' NOT NULL,
      garment_price INTEGER DEFAULT 0 NOT NULL,
      printing_price INTEGER DEFAULT 0 NOT NULL,
      setup_fee INTEGER DEFAULT 0 NOT NULL,
      packaging_fee INTEGER DEFAULT 0 NOT NULL,
      shipping_fee INTEGER DEFAULT 0 NOT NULL,
      urgency_fee INTEGER DEFAULT 0 NOT NULL,
      other_fees INTEGER DEFAULT 0 NOT NULL,
      subtotal INTEGER DEFAULT 0 NOT NULL,
      discount INTEGER DEFAULT 0 NOT NULL,
      tax INTEGER DEFAULT 0 NOT NULL,
      total INTEGER DEFAULT 0 NOT NULL,
      currency TEXT DEFAULT 'INR' NOT NULL,
      notes TEXT DEFAULT '' NOT NULL,
      line_items JSONB,
      expires_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    ALTER TABLE bulk_order_quotes ADD COLUMN IF NOT EXISTS payment_gateway_order_id TEXT;
    ALTER TABLE bulk_order_quotes ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMP;

    CREATE TABLE IF NOT EXISTS bulk_order_messages (
      id SERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES bulk_order_requests(id) ON DELETE CASCADE,
      sender TEXT NOT NULL,
      sender_name TEXT,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bulk_order_status_history (
      id SERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES bulk_order_requests(id) ON DELETE CASCADE,
      old_status TEXT,
      new_status TEXT NOT NULL,
      changed_by TEXT DEFAULT 'admin' NOT NULL,
      note TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id SERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT DEFAULT 'percentage' NOT NULL,
      discount_value INTEGER DEFAULT 10 NOT NULL,
      is_active BOOLEAN DEFAULT TRUE NOT NULL,
      expires_at TIMESTAMP,
      max_uses INTEGER,
      usage_count INTEGER DEFAULT 0 NOT NULL,
      min_order_value INTEGER DEFAULT 0,
      per_customer_limit INTEGER,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      id TEXT PRIMARY KEY,
      store_name TEXT DEFAULT 'Fregoro Studios' NOT NULL,
      contact_email TEXT DEFAULT 'hello@fregorostudios.com' NOT NULL,
      logo_url TEXT,
      tax_rate INTEGER DEFAULT 0 NOT NULL,
      new_order_email BOOLEAN DEFAULT TRUE NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipping_zones (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      states JSONB DEFAULT '[]'::jsonb NOT NULL,
      rate_type TEXT DEFAULT 'flat' NOT NULL,
      rate_value INTEGER DEFAULT 0 NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS limited_editions (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      product_id TEXT NOT NULL UNIQUE,
      enabled BOOLEAN DEFAULT FALSE NOT NULL,
      starts_at TIMESTAMP,
      ends_at TIMESTAMP,
      title TEXT DEFAULT '' NOT NULL,
      tagline TEXT DEFAULT '' NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      cover_image TEXT,
      gallery_images JSONB DEFAULT '[]'::jsonb NOT NULL,
      design_id TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS limited_edition_stock (
      id TEXT PRIMARY KEY,
      edition_id TEXT NOT NULL REFERENCES limited_editions(id) ON DELETE CASCADE,
      variant_id TEXT NOT NULL,
      size TEXT DEFAULT '' NOT NULL,
      listed BOOLEAN DEFAULT TRUE NOT NULL,
      capacity INTEGER DEFAULT 0 NOT NULL,
      available INTEGER DEFAULT 0 NOT NULL,
      price INTEGER DEFAULT 0 NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wall_layouts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      badge TEXT,
      wall_width_mm INTEGER DEFAULT 1600 NOT NULL,
      wall_height_mm INTEGER DEFAULT 1050 NOT NULL,
      coverage_label TEXT DEFAULT '160 × 105 cm' NOT NULL,
      physical_print_count INTEGER DEFAULT 5 NOT NULL,
      logical_artwork_count INTEGER DEFAULT 5 NOT NULL,
      recommended_room TEXT DEFAULT 'Living Room',
      recommended_wall_width TEXT DEFAULT '2.0 – 2.5 m',
      recommended_themes JSONB DEFAULT '[]'::jsonb NOT NULL,
      base_price INTEGER DEFAULT 699 NOT NULL,
      compare_at_price INTEGER,
      slots JSONB DEFAULT '[]'::jsonb NOT NULL,
      split_groups JSONB DEFAULT '[]'::jsonb NOT NULL,
      published BOOLEAN DEFAULT TRUE NOT NULL,
      version INTEGER DEFAULT 1 NOT NULL,
      preview_image TEXT,
      sort_order INTEGER DEFAULT 0 NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS magazine_templates (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'fashion' NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      cover_image TEXT,
      badge TEXT DEFAULT 'NEW',
      price INTEGER DEFAULT 499 NOT NULL,
      pages JSONB DEFAULT '[]'::jsonb NOT NULL,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_events (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      recipient TEXT NOT NULL,
      subject TEXT DEFAULT '' NOT NULL,
      status TEXT DEFAULT 'pending' NOT NULL,
      provider_message_id TEXT,
      error TEXT,
      payload JSONB,
      request_id INTEGER REFERENCES bulk_order_requests(id) ON DELETE CASCADE,
      submission_id INTEGER REFERENCES contact_submissions(id) ON DELETE CASCADE,
      order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bulk_order_artworks (
      id SERIAL PRIMARY KEY,
      request_id INTEGER NOT NULL REFERENCES bulk_order_requests(id) ON DELETE CASCADE,
      placement TEXT NOT NULL,
      label TEXT,
      file_url TEXT NOT NULL,
      file_key TEXT,
      file_name TEXT NOT NULL,
      file_type TEXT DEFAULT 'image/png' NOT NULL,
      file_size INTEGER,
      print_size TEXT,
      dimensions_mm TEXT,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS limited_edition_reservations (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      edition_id TEXT NOT NULL REFERENCES limited_editions(id) ON DELETE CASCADE,
      stock_id TEXT NOT NULL REFERENCES limited_edition_stock(id) ON DELETE CASCADE,
      quantity INTEGER DEFAULT 1 NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      released_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMP NOT NULL,
      used_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    );
  `);

      await seedInitialAdminData();
      initialized = true;
    } finally {
      initPromise = null;
    }
  })();
  return initPromise;
}

async function seedInitialAdminData() {
  await db
    .insert(schema.storeSettings)
    .values({
      id: 'singleton',
      storeName: 'Fregoro Studios',
      contactEmail: 'hello@fregorostudios.com',
      taxRate: 0,
      newOrderEmail: true,
    })
    .onConflictDoNothing();

  const catCount = await db.select({ count: sql<number>`count(*)::int` }).from(schema.categories);
  if ((catCount[0]?.count ?? 0) === 0) {
    const catValues = (categoriesSeed as Array<Record<string, any>>).map((c) => ({
      id: `cat_${String(c.slug)}`,
      slug: String(c.slug),
      name: String(c.name || c.slug),
      description: String(c.description || ''),
      tagline: String(c.tagline || ''),
      productCount: Number(c.productCount || 0),
      featured: Boolean(c.featured),
      gradient: String(c.gradient || 'from-zinc-700 to-zinc-900'),
      image: typeof c.image === 'string' ? c.image : null,
    }));
    if (catValues.length > 0) {
      await db.insert(schema.categories).values(catValues).onConflictDoNothing();
    }
  }

  const prodCount = await db.select({ count: sql<number>`count(*)::int` }).from(schema.products);
  if ((prodCount[0]?.count ?? 0) === 0) {
    const prodList = productsSeed as Array<Record<string, any>>;
    const prodValues = prodList.map((p) => ({
      id: String(p.id),
      slug: String(p.slug || p.id),
      name: String(p.name || p.id),
      tagline: String(p.tagline || ''),
      description: String(p.description || ''),
      categorySlug: String(p.categorySlug || 'tees'),
      basePrice: Math.round(Number(p.basePrice || 0)),
      customizable: Boolean(p.customizable),
      tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
      featured: Boolean(p.featured),
      sizes: Array.isArray(p.sizes) ? p.sizes.map(String) : [],
      sizePrices:
        p.sizePrices && typeof p.sizePrices === 'object' ? (p.sizePrices as Record<string, number>) : null,
      sizeStock:
        p.sizeStock && typeof p.sizeStock === 'object' ? (p.sizeStock as Record<string, unknown>) : null,
    }));

    const variantValues: Array<{
      id: string;
      productId: string;
      name: string;
      color: string;
      colorHex: string;
      price: number;
      images: string[];
      inStock: boolean;
      reorderThreshold: number;
      stockQuantity: number;
    }> = [];

    for (const p of prodList) {
      const vs = Array.isArray(p.variants) ? p.variants : [];
      for (let i = 0; i < vs.length; i++) {
        const v = vs[i];
        variantValues.push({
          id: String(v.id || `var_${p.id}_${i}`),
          productId: String(p.id),
          name: String(v.name || 'Default'),
          color: String(v.color || 'Default'),
          colorHex: String(v.colorHex || '#0E0E0F'),
          price: Math.round(Number(v.price ?? p.basePrice ?? 0)),
          images: Array.isArray(v.images) ? v.images.map(String) : [],
          inStock: v.inStock !== false,
          reorderThreshold: Number(v.reorderThreshold ?? 5),
          stockQuantity: Number(v.stockQuantity ?? 100),
        });
      }
    }

    for (let i = 0; i < prodValues.length; i += 100) {
      await db.insert(schema.products).values(prodValues.slice(i, i + 100)).onConflictDoNothing();
    }
    for (let i = 0; i < variantValues.length; i += 100) {
      await db
        .insert(schema.productVariants)
        .values(variantValues.slice(i, i + 100))
        .onConflictDoNothing();
    }
  }

  const layoutCount = await db.select({ count: sql<number>`count(*)::int` }).from(schema.wallLayouts);
  if ((layoutCount[0]?.count ?? 0) === 0) {
    const wlList = wallLayoutsSeed as Array<Record<string, any>>;
    const wlValues = wlList.map((wl, idx) => ({
      id: String(wl.id),
      slug: String(wl.slug || wl.id),
      name: String(wl.name || wl.id),
      description: String(wl.description || ''),
      badge: typeof wl.badge === 'string' ? wl.badge : null,
      wallWidthMm: Number(wl.wallWidthMm || 1600),
      wallHeightMm: Number(wl.wallHeightMm || 1050),
      coverageLabel: String(wl.coverageLabel || '160 × 105 cm'),
      physicalPrintCount: Number(wl.physicalPrintCount || 5),
      logicalArtworkCount: Number(wl.logicalArtworkCount || 5),
      recommendedRoom: String(wl.recommendedRoom || 'Living Room'),
      recommendedWallWidth: String(wl.recommendedWallWidth || '2.0 – 2.5 m'),
      recommendedThemes: Array.isArray(wl.recommendedThemes) ? wl.recommendedThemes.map(String) : [],
      basePrice: Math.round(Number(wl.basePrice || 699)),
      compareAtPrice:
        typeof wl.compareAtPrice === 'number' ? Math.round(wl.compareAtPrice) : null,
      slots: Array.isArray(wl.slots) ? wl.slots : [],
      splitGroups: Array.isArray(wl.splitGroups) ? wl.splitGroups : [],
      published: wl.published !== false,
      version: Number(wl.version || 1),
      previewImage: typeof wl.previewImage === 'string' ? wl.previewImage : null,
      sortOrder: idx,
    }));
    if (wlValues.length > 0) {
      await db.insert(schema.wallLayouts).values(wlValues).onConflictDoNothing();
    }
  }
}
