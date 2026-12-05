import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';

// ── 1. Auth & Customer Account ────────────────────────────────────────────────

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').default('').notNull(),
  phone: text('phone').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  token: text('token').notNull().unique(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  label: text('label').default('Home').notNull(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  street: text('street').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  zip: text('zip').notNull(),
  country: text('country').default('India').notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wishlistItems = pgTable('wishlist_items', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  productId: text('product_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const savedDesigns = pgTable('saved_designs', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  productId: text('product_id').notNull(),
  garmentType: text('garment_type').default('regular-t-shirt').notNull(),
  previewUrl: text('preview_url').default('').notNull(),
  configData: jsonb('config_data').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ── 2. Cart & Checkout Orders ─────────────────────────────────────────────────

export const carts = pgTable('carts', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cartItems = pgTable('cart_items', {
  id: serial('id').primaryKey(),
  cartId: integer('cart_id')
    .notNull()
    .references(() => carts.id, { onDelete: 'cascade' }),
  productId: text('product_id').notNull(),
  productSlug: text('product_slug').notNull(),
  productName: text('product_name').notNull(),
  variantId: text('variant_id').notNull(),
  variantName: text('variant_name').notNull(),
  size: text('size').default('Standard').notNull(),
  unitPrice: integer('unit_price').notNull(),
  quantity: integer('quantity').default(1).notNull(),
  imageUrl: text('image_url').default('').notNull(),
  customization: jsonb('customization').$type<Record<string, unknown> | null>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export interface ShippingAddressJson {
  name: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  publicOrderId: text('public_order_id').notNull().unique(),
  sessionId: text('session_id').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone').notNull(),
  shippingAddress: jsonb('shipping_address').$type<ShippingAddressJson>().notNull(),
  couponCode: text('coupon_code'),
  discount: integer('discount').default(0).notNull(),
  subtotal: integer('subtotal').notNull(),
  shippingFee: integer('shipping_fee').default(0).notNull(),
  total: integer('total').notNull(),
  currency: text('currency').default('INR').notNull(),
  paymentProvider: text('payment_provider').default('cashfree').notNull(),
  paymentStatus: text('payment_status').default('pending').notNull(),
  orderStatus: text('order_status').default('pending_payment').notNull(),
  cfOrderId: text('cf_order_id'),
  paymentSessionId: text('payment_session_id'),
  cfPaymentId: text('cf_payment_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  productId: text('product_id').notNull(),
  productSlug: text('product_slug').notNull(),
  productName: text('product_name').notNull(),
  variantId: text('variant_id').notNull(),
  variantName: text('variant_name').notNull(),
  size: text('size').default('Standard').notNull(),
  unitPrice: integer('unit_price').notNull(),
  quantity: integer('quantity').notNull(),
  totalPrice: integer('total_price').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  customization: jsonb('customization').$type<Record<string, unknown> | null>(),
});

// ── 3. Reviews, Coupons, Contact & Newsletter ─────────────────────────────────

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  productId: text('product_id').notNull(),
  authorName: text('author_name').notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  verified: boolean('verified').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactSubmissions = pgTable('contact_submissions', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ── 4. Bulk Orders ────────────────────────────────────────────────────────────

export const bulkOrderRequests = pgTable('bulk_order_requests', {
  id: serial('id').primaryKey(),
  requestCode: text('request_code').notNull().unique(),
  sessionId: text('session_id').notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  contactName: text('contact_name').notNull(),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone').notNull(),
  organization: text('organization').default('').notNull(),
  eventType: text('event_type').default('Corporate / Team').notNull(),
  notes: text('notes').default('').notNull(),
  items: jsonb('items').$type<Array<Record<string, unknown>>>().notNull(),
  estimatedTotal: integer('estimated_total').default(0).notNull(),
  status: text('status').default('submitted').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ── 5. Studios Persistence (Wall Studio & Magazine Studio) ────────────────────

export const savedWalls = pgTable('saved_walls', {
  id: serial('id').primaryKey(),
  shareId: text('share_id').notNull().unique(),
  sessionId: text('session_id').notNull(),
  title: text('title').default('My Wall Composition').notNull(),
  layoutId: text('layout_id').notNull(),
  slotsData: jsonb('slots_data').$type<Array<Record<string, unknown>>>().notNull(),
  previewImageUrl: text('preview_image_url').default('').notNull(),
  totalPrice: integer('total_price').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedMagazines = pgTable('saved_magazines', {
  id: serial('id').primaryKey(),
  magazineId: text('magazine_id').notNull().unique(),
  sessionId: text('session_id').notNull(),
  templateId: text('template_id').notNull(),
  title: text('title').default('Untitled Publication').notNull(),
  pagesData: jsonb('pages_data').$type<Array<Record<string, unknown>>>().notNull(),
  specData: jsonb('spec_data').$type<Record<string, unknown>>().notNull(),
  thumbnailUrl: text('thumbnail_url').default('').notNull(),
  pdfUrl: text('pdf_url').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const uploadedAssets = pgTable('uploaded_assets', {
  id: serial('id').primaryKey(),
  assetId: text('asset_id').notNull().unique(),
  sessionId: text('session_id').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  dataUrl: text('data_url').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clothingCuratedPlacements = pgTable('clothing_curated_placements', {
  key: text('key').primaryKey(),
  data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
