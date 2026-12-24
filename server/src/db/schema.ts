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
  role: text('role').default('CUSTOMER').notNull(),
  notes: text('notes').default('').notNull(),
  visitCount: integer('visit_count').default(0).notNull(),
  loginCount: integer('login_count').default(0).notNull(),
  lastVisitedAt: timestamp('last_visited_at'),
  lastLoginAt: timestamp('last_login_at'),
  authProvider: text('auth_provider').default('email').notNull(),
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
  paymentProvider: text('payment_provider').default('razorpay').notNull(),
  paymentStatus: text('payment_status').default('pending').notNull(),
  orderStatus: text('order_status').default('pending_payment').notNull(),
  shippingMethod: text('shipping_method').default('standard').notNull(),
  internalNotes: text('internal_notes').default('').notNull(),
  invoiceNumber: text('invoice_number'),
  carrier: text('carrier'),
  trackingNumber: text('tracking_number'),
  trackingUrl: text('tracking_url'),
  tax: integer('tax').default(0).notNull(),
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
  phone: text('phone').default('').notNull(),
  company: text('company').default('').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').default('new').notNull(),
  emailStatus: text('email_status').default('sent').notNull(),
  emailError: text('email_error'),
  adminEmailSent: boolean('admin_email_sent').default(false).notNull(),
  customerEmailSent: boolean('customer_email_sent').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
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
  companyName: text('company_name').default('').notNull(),
  eventName: text('event_name').default('').notNull(),
  eventType: text('event_type').default('Corporate / Team').notNull(),
  orderType: text('order_type').default('custom').notNull(),
  totalQuantity: integer('total_quantity').default(0).notNull(),
  requiredDeliveryDate: text('required_delivery_date'),
  eventDate: text('event_date'),
  isUrgent: boolean('is_urgent').default(false).notNull(),
  shippingMethod: text('shipping_method').default('delivery').notNull(),
  shippingAddress: jsonb('shipping_address').$type<Record<string, unknown> | null>(),
  packagingPreference: text('packaging_preference'),
  packagingNotes: text('packaging_notes'),
  customLabelOption: text('custom_label_option'),
  customLabelNotes: text('custom_label_notes'),
  contactPreference: text('contact_preference'),
  notes: text('notes').default('').notNull(),
  items: jsonb('items').$type<Array<Record<string, unknown>>>().notNull(),
  estimatedTotal: integer('estimated_total').default(0).notNull(),
  status: text('status').default('submitted').notNull(),
  adminEmailSent: boolean('admin_email_sent').default(false).notNull(),
  customerEmailSent: boolean('customer_email_sent').default(false).notNull(),
  adminNotes: text('admin_notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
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

// ── 6. Catalog, Admin Operations, Coupons, Settings & Limited Editions ────────

export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').default('').notNull(),
  tagline: text('tagline').default('').notNull(),
  productCount: integer('product_count').default(0).notNull(),
  featured: boolean('featured').default(false).notNull(),
  gradient: text('gradient').default('from-zinc-700 to-zinc-900').notNull(),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').default('').notNull(),
  description: text('description').default('').notNull(),
  categorySlug: text('category_slug').notNull(),
  basePrice: integer('base_price').default(0).notNull(),
  customizable: boolean('customizable').default(false).notNull(),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  featured: boolean('featured').default(false).notNull(),
  sizes: jsonb('sizes').$type<string[]>().default([]).notNull(),
  sizePrices: jsonb('size_prices').$type<Record<string, number> | null>(),
  sizeStock: jsonb('size_stock').$type<Record<string, unknown> | null>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const productVariants = pgTable('product_variants', {
  id: text('id').primaryKey(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  color: text('color').default('Default').notNull(),
  colorHex: text('color_hex').default('#0E0E0F').notNull(),
  price: integer('price').default(0).notNull(),
  images: jsonb('images').$type<string[]>().default([]).notNull(),
  inStock: boolean('in_stock').default(true).notNull(),
  reorderThreshold: integer('reorder_threshold').default(5).notNull(),
  stockQuantity: integer('stock_quantity').default(100).notNull(),
});

export const orderStatusHistory = pgTable('order_status_history', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  oldStatus: text('old_status'),
  newStatus: text('new_status').notNull(),
  changedBy: text('changed_by'),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bulkOrderQuotes = pgTable('bulk_order_quotes', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .notNull()
    .references(() => bulkOrderRequests.id, { onDelete: 'cascade' }),
  version: integer('version').default(1).notNull(),
  status: text('status').default('sent').notNull(),
  garmentPrice: integer('garment_price').default(0).notNull(),
  printingPrice: integer('printing_price').default(0).notNull(),
  setupFee: integer('setup_fee').default(0).notNull(),
  packagingFee: integer('packaging_fee').default(0).notNull(),
  shippingFee: integer('shipping_fee').default(0).notNull(),
  urgencyFee: integer('urgency_fee').default(0).notNull(),
  otherFees: integer('other_fees').default(0).notNull(),
  subtotal: integer('subtotal').default(0).notNull(),
  discount: integer('discount').default(0).notNull(),
  tax: integer('tax').default(0).notNull(),
  total: integer('total').default(0).notNull(),
  currency: text('currency').default('INR').notNull(),
  notes: text('notes').default('').notNull(),
  lineItems: jsonb('line_items').$type<Array<Record<string, unknown>> | null>(),
  paymentGatewayOrderId: text('payment_gateway_order_id'),
  acceptedAt: timestamp('accepted_at'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bulkOrderMessages = pgTable('bulk_order_messages', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .notNull()
    .references(() => bulkOrderRequests.id, { onDelete: 'cascade' }),
  sender: text('sender').notNull(),
  senderName: text('sender_name'),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bulkOrderStatusHistory = pgTable('bulk_order_status_history', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .notNull()
    .references(() => bulkOrderRequests.id, { onDelete: 'cascade' }),
  oldStatus: text('old_status'),
  newStatus: text('new_status').notNull(),
  changedBy: text('changed_by').default('admin').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  discountType: text('discount_type').default('percentage').notNull(),
  discountValue: integer('discount_value').default(10).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  expiresAt: timestamp('expires_at'),
  maxUses: integer('max_uses'),
  usageCount: integer('usage_count').default(0).notNull(),
  minOrderValue: integer('min_order_value').default(0),
  perCustomerLimit: integer('per_customer_limit'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  id: text('id').primaryKey(),
  storeName: text('store_name').default('Fregoro Studios').notNull(),
  contactEmail: text('contact_email').default('hello@fregorostudios.com').notNull(),
  logoUrl: text('logo_url'),
  taxRate: integer('tax_rate').default(0).notNull(),
  newOrderEmail: boolean('new_order_email').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shippingZones = pgTable('shipping_zones', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  states: jsonb('states').$type<string[]>().default([]).notNull(),
  rateType: text('rate_type').default('flat').notNull(),
  rateValue: integer('rate_value').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const limitedEditions = pgTable('limited_editions', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  productId: text('product_id').notNull().unique(),
  enabled: boolean('enabled').default(false).notNull(),
  startsAt: timestamp('starts_at'),
  endsAt: timestamp('ends_at'),
  title: text('title').default('').notNull(),
  tagline: text('tagline').default('').notNull(),
  description: text('description').default('').notNull(),
  coverImage: text('cover_image'),
  galleryImages: jsonb('gallery_images').$type<string[]>().default([]).notNull(),
  designId: text('design_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const limitedEditionStock = pgTable('limited_edition_stock', {
  id: text('id').primaryKey(),
  editionId: text('edition_id')
    .notNull()
    .references(() => limitedEditions.id, { onDelete: 'cascade' }),
  variantId: text('variant_id').notNull(),
  size: text('size').default('').notNull(),
  listed: boolean('listed').default(true).notNull(),
  capacity: integer('capacity').default(0).notNull(),
  available: integer('available').default(0).notNull(),
  price: integer('price').default(0).notNull(),
});

export const wallLayouts = pgTable('wall_layouts', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').default('').notNull(),
  badge: text('badge'),
  wallWidthMm: integer('wall_width_mm').default(1600).notNull(),
  wallHeightMm: integer('wall_height_mm').default(1050).notNull(),
  coverageLabel: text('coverage_label').default('160 × 105 cm').notNull(),
  physicalPrintCount: integer('physical_print_count').default(5).notNull(),
  logicalArtworkCount: integer('logical_artwork_count').default(5).notNull(),
  recommendedRoom: text('recommended_room').default('Living Room'),
  recommendedWallWidth: text('recommended_wall_width').default('2.0 – 2.5 m'),
  recommendedThemes: jsonb('recommended_themes').$type<string[]>().default([]).notNull(),
  basePrice: integer('base_price').default(699).notNull(),
  compareAtPrice: integer('compare_at_price'),
  slots: jsonb('slots').$type<Array<Record<string, unknown>>>().default([]).notNull(),
  splitGroups: jsonb('split_groups').$type<Array<Record<string, unknown>>>().default([]).notNull(),
  published: boolean('published').default(true).notNull(),
  version: integer('version').default(1).notNull(),
  previewImage: text('preview_image'),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const magazineTemplates = pgTable('magazine_templates', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').default('fashion').notNull(),
  description: text('description').default('').notNull(),
  coverImage: text('cover_image'),
  badge: text('badge').default('NEW'),
  price: integer('price').default(499).notNull(),
  pages: jsonb('pages').$type<Array<Record<string, unknown>>>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ── 7. Transactional Email Events, Bulk Artworks, Limited Reservations & Reset Tokens ──

export const emailEvents = pgTable('email_events', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(),
  recipient: text('recipient').notNull(),
  subject: text('subject').default('').notNull(),
  status: text('status').default('pending').notNull(),
  providerMessageId: text('provider_message_id'),
  error: text('error'),
  payload: jsonb('payload').$type<Record<string, unknown> | null>(),
  requestId: integer('request_id').references(() => bulkOrderRequests.id, { onDelete: 'cascade' }),
  submissionId: integer('submission_id').references(() => contactSubmissions.id, { onDelete: 'cascade' }),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bulkOrderArtworks = pgTable('bulk_order_artworks', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id')
    .notNull()
    .references(() => bulkOrderRequests.id, { onDelete: 'cascade' }),
  placement: text('placement').notNull(),
  label: text('label'),
  fileUrl: text('file_url').notNull(),
  fileKey: text('file_key'),
  fileName: text('file_name').notNull(),
  fileType: text('file_type').default('image/png').notNull(),
  fileSize: integer('file_size'),
  printSize: text('print_size'),
  dimensionsMm: text('dimensions_mm'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const limitedEditionReservations = pgTable('limited_edition_reservations', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  editionId: text('edition_id')
    .notNull()
    .references(() => limitedEditions.id, { onDelete: 'cascade' }),
  stockId: text('stock_id')
    .notNull()
    .references(() => limitedEditionStock.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').default(1).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  releasedAt: timestamp('released_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  email: text('email').notNull(),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
