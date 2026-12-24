function readBuildPublicApiUrl(): string | undefined {
  try {
    return (import.meta.env.PUBLIC_API_URL as string | undefined)?.replace(/\/+$/, '');
  } catch {
    return undefined;
  }
}

function isLocalhostUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
}

export const API_BASE = readBuildPublicApiUrl() || 'http://localhost:4000';

export const R2_PUBLIC_URL = 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';

const R2_DIRECT_PREFIXES = [
  '/plain-mockups/',
  '/3d-assets/',
  '/clothing-designs/',
  '/templates/',
  '/textures/',
  '/posters/',
  '/single-posters/',
  '/plain-tees/',
  '/images/hero/',
  '/images/products/',
  '/images/mockups/',
  '/images/fregoro-',
];

function isHostedFrontendOrigin(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === 'fregorostudios.com' ||
    h.endsWith('.fregorostudios.com') ||
    h.endsWith('.fregorostudios.pages.dev') ||
    h === 'fregorostudios.pages.dev'
  );
}

/**
 * Returns the runtime API origin: uses same-origin on deployed Cloudflare Pages
 * storefronts so `/api/*` routes through Cloudflare's edge proxy (preventing
 * cross-origin / ISP blocks on `*.up.railway.app`), keeps `localhost:4000`
 * during local development, and uses `PUBLIC_API_URL` elsewhere.
 */
export function getRuntimeApiBase(): string {
  const configured = readBuildPublicApiUrl();
  if (typeof window !== 'undefined') {
    const h = window.location.hostname;
    const isLocalPage = h === 'localhost' || h === '127.0.0.1';
    if (!isLocalPage) {
      if (isHostedFrontendOrigin(h)) return '';
      if (configured && !isLocalhostUrl(configured)) return configured;
      return '';
    }
  }
  if (configured) return configured;
  return 'http://localhost:4000';
}

/**
 * Resolve product, mockup, and API media URLs consistently across SSR, dev,
 * and static export builds (resolving design previews, gitignored R2 assets,
 * and `/api/*` endpoints).
 */
const BROKEN_R2_ACCOUNT_ORIGIN = 'https://pub-dc27e0b13ac01c0c736ef7cbc5a86b5b.r2.dev';

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith(BROKEN_R2_ACCOUNT_ORIGIN)) {
    return `${R2_PUBLIC_URL}${url.slice(BROKEN_R2_ACCOUNT_ORIGIN.length)}`;
  }
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  const designPreviewMatch = url.match(/^\/api\/clothing-designs\/(design-\d+)\/preview(?:\?(.*))?$/);
  if (designPreviewMatch) {
    const designId = designPreviewMatch[1];
    const params = new URLSearchParams(designPreviewMatch[2] || '');
    const artId = params.get('artId') || 'art-1';
    const type = params.get('type') === 'studio' ? 'studio' : 'thumb';
    return `${R2_PUBLIC_URL}/clothing-designs/${designId}/previews/${type}_${artId}.webp`;
  }
  if (R2_DIRECT_PREFIXES.some((prefix) => url.startsWith(prefix))) {
    return `${R2_PUBLIC_URL}${url}`;
  }
  if (url.startsWith('/api/')) {
    return `${getRuntimeApiBase()}${url}`;
  }
  return url;
}

const CART_SESSION_KEY = 'fregoro_cart_session';
const AUTH_TOKEN_KEY = 'fregoro_auth_token';
const CURRENCY_KEY = 'fregoro_currency';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; rate: number }> = {
  INR: { symbol: '₹', rate: 1 },
  USD: { symbol: '$', rate: 0.012 },
  EUR: { symbol: '€', rate: 0.011 },
  GBP: { symbol: '£', rate: 0.0095 },
};

export function getCurrency(): CurrencyCode {
  if (typeof window === 'undefined') return 'INR';
  const stored = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
  return stored && CURRENCY_RATES[stored] ? stored : 'INR';
}

export function setCurrency(code: CurrencyCode) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CURRENCY_KEY, code);
  window.dispatchEvent(new CustomEvent('fregoro:currency-updated', { detail: code }));
}

export function formatMoney(inrAmount: number, currency?: CurrencyCode): string {
  const active = currency || getCurrency();
  const cfg = CURRENCY_RATES[active] || CURRENCY_RATES.INR;
  const converted = inrAmount * cfg.rate;
  if (active === 'INR') {
    return `${cfg.symbol}${Math.round(converted).toLocaleString('en-IN')}`;
  }
  return `${cfg.symbol}${converted.toFixed(2)}`;
}

export function getCartSessionId(): string {
  if (typeof window === 'undefined') return 'guest-ssr';
  let id = localStorage.getItem(CART_SESSION_KEY);
  if (!id) {
    id = `sess_${crypto.randomUUID()}`;
    localStorage.setItem(CART_SESSION_KEY, id);
  }
  return id;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
  window.dispatchEvent(new CustomEvent('fregoro:auth-updated'));
}

export function notifyCartUpdated(cart?: CartResponse) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fregoro:cart-updated', { detail: cart }));
  }
}

export function notifyWishlistUpdated(items?: string[]) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fregoro:wishlist-updated', { detail: items }));
  }
}

export function openOverlay(name: 'cart' | 'wishlist' | 'search') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(`fregoro:open-${name}`));
  }
}

export interface CartItem {
  id: number;
  cartId: number;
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

export interface CartResponse {
  cartId: number;
  sessionId: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
}

export interface AuthUser {
  id: number | string;
  email: string;
  fullName: string;
  phone: string;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const sessionId = getCartSessionId();
  const token = getAuthToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'x-cart-session': sessionId,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.headers || {}),
  };

  const base = getRuntimeApiBase();
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...init, headers });
  } catch (err) {
    if (base && typeof window !== 'undefined') {
      try {
        res = await fetch(path, { ...init, headers });
      } catch {
        throw new Error(
          'Unable to reach the Fregoro server right now. Please check your internet connection and try again.',
        );
      }
    } else {
      throw new Error(
        err instanceof Error && !/failed to fetch/i.test(err.message)
          ? err.message
          : 'Unable to reach the Fregoro server right now. Please check your internet connection and try again.',
      );
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Cart
  getCart: () => apiFetch<CartResponse>('/api/cart'),

  addToCart: async (payload: {
    productId: string;
    productSlug: string;
    productName: string;
    variantId: string;
    variantName: string;
    size: string;
    unitPrice: number;
    quantity?: number;
    imageUrl: string;
    customization?: Record<string, unknown> | null;
  }) => {
    const cart = await apiFetch<CartResponse>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    notifyCartUpdated(cart);
    return cart;
  },

  updateCartQuantity: async (itemId: number, quantity: number) => {
    const cart = await apiFetch<CartResponse>(`/api/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    notifyCartUpdated(cart);
    return cart;
  },

  removeCartItem: async (itemId: number) => {
    const cart = await apiFetch<CartResponse>(`/api/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    notifyCartUpdated(cart);
    return cart;
  },

  clearCart: async () => {
    const cart = await apiFetch<CartResponse>('/api/cart', {
      method: 'DELETE',
    });
    notifyCartUpdated(cart);
    return cart;
  },

  // Catalog
  getProducts: (params?: { category?: string; featured?: boolean; q?: string; limit?: number }) => {
    const search = new URLSearchParams();
    if (params?.category) search.set('category', params.category);
    if (params?.featured) search.set('featured', 'true');
    if (params?.q) search.set('q', params.q);
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return apiFetch<{ products: any[]; total: number }>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  // Checkout & Orders
  validateCoupon: (code: string, subtotal: number) =>
    apiFetch<{ ok: boolean; code: string; discount: number; message: string }>(
      '/api/coupons/validate',
      { method: 'POST', body: JSON.stringify({ code, subtotal }) },
    ),

  checkout: (payload: {
    couponCode?: string;
    customer: {
      name: string;
      email: string;
      phone: string;
      street: string;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
  }) =>
    apiFetch<{
      ok: boolean;
      publicOrderId: string;
      total: number;
      discount: number;
      currency: string;
      paymentSessionId: string;
      cfOrderId: string;
      environment: string;
    }>('/api/checkout', {
      method: 'POST',
      body: JSON.stringify({
        sessionId: getCartSessionId(),
        couponCode: payload.couponCode,
        returnUrlBase: typeof window !== 'undefined' ? window.location.origin : undefined,
        customer: payload.customer,
      }),
    }),

  verifyPayment: (orderId: string) =>
    apiFetch<{ ok: boolean; order: any; items: any[] }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    }),

  getOrder: (publicOrderId: string) =>
    apiFetch<{ ok: boolean; order: any; items: any[] }>(
      `/api/orders/${encodeURIComponent(publicOrderId)}`,
    ),

  // Auth
  signup: async (payload: { email: string; password: string; fullName: string; phone?: string }) => {
    const res = await apiFetch<{ ok: boolean; token: string; user: AuthUser }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  login: async (payload: { email: string; password: string }) => {
    const res = await apiFetch<{ ok: boolean; token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  logout: async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
  },

  getMe: () => apiFetch<{ ok: boolean; user: AuthUser | null }>('/api/auth/me'),

  forgotPassword: (email: string) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (email: string, newPassword: string, token?: string) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ ...(email ? { email } : {}), ...(token ? { token } : {}), newPassword }),
    }),

  // Account & Wishlist
  getWishlist: () => apiFetch<{ ok: boolean; items: string[] }>('/api/wishlist'),

  toggleWishlist: async (productId: string) => {
    const res = await apiFetch<{ ok: boolean; items: string[] }>('/api/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
    notifyWishlistUpdated(res.items);
    return res;
  },

  getAccountOrders: () => apiFetch<{ ok: boolean; orders: any[] }>('/api/account/orders'),

  getAddresses: () => apiFetch<{ ok: boolean; addresses: any[] }>('/api/account/addresses'),

  createAddress: (payload: {
    label: string;
    name: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    zip: string;
    country?: string;
    isDefault?: boolean;
  }) =>
    apiFetch<{ ok: boolean; address: any }>('/api/account/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteAddress: (id: number | string) =>
    apiFetch<{ ok: boolean }>(`/api/account/addresses/${id}`, { method: 'DELETE' }),

  getSavedDesigns: () => apiFetch<{ ok: boolean; designs: any[] }>('/api/account/designs'),

  saveDesign: (payload: {
    title: string;
    productId: string;
    garmentType: string;
    previewUrl: string;
    configData: Record<string, unknown>;
  }) =>
    apiFetch<{ ok: boolean; design: any }>('/api/account/designs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Reviews
  getHomeReviews: () => apiFetch<{ ok: boolean; reviews: any[] }>('/api/reviews/home'),

  getProductReviews: (productId: string) =>
    apiFetch<{ ok: boolean; reviews: any[]; averageRating: number; totalCount: number }>(
      `/api/products/${encodeURIComponent(productId)}/reviews`,
    ),

  postProductReview: (productId: string, payload: { authorName: string; rating: number; comment: string }) =>
    apiFetch<{ ok: boolean; review: any }>(
      `/api/products/${encodeURIComponent(productId)}/reviews`,
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  // Bulk Orders
  getBulkOrders: () => apiFetch<{ ok: boolean; requests: any[] }>('/api/bulk-orders'),

  createBulkOrder: (payload: {
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    organization?: string;
    eventType?: string;
    notes?: string;
    items: Array<Record<string, unknown>>;
    estimatedTotal: number;
  }) =>
    apiFetch<{ ok: boolean; request: any }>('/api/bulk-orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getBulkOrderByCode: (code: string) =>
    apiFetch<{ ok: boolean; request: any }>(`/api/bulk-orders/${encodeURIComponent(code)}`),

  // Studios Persistence & Uploads
  uploadAsset: (payload: { fileName: string; mimeType: string; dataUrl: string }) =>
    apiFetch<{ ok: boolean; assetId: string; url: string; dataUrl: string }>('/api/uploads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveWall: (payload: {
    title: string;
    layoutId: string;
    slotsData: Array<Record<string, unknown>>;
    previewImageUrl?: string;
    totalPrice: number;
  }) =>
    apiFetch<{ ok: boolean; wall: any }>('/api/wall-studio/saved', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSavedWalls: () => apiFetch<{ ok: boolean; walls: any[] }>('/api/wall-studio/saved'),

  getWallByShareId: (shareId: string) =>
    apiFetch<{ ok: boolean; wall: any }>(`/api/wall-studio/saved/${encodeURIComponent(shareId)}`),

  getMagazineProjects: () => apiFetch<{ ok: boolean; projects: any[] }>('/api/magazine/projects'),

  saveMagazineProject: (payload: {
    magazineId?: string;
    templateId: string;
    title: string;
    pagesData: Array<Record<string, unknown>>;
    specData?: Record<string, unknown>;
    thumbnailUrl?: string;
    pdfUrl?: string;
  }) =>
    apiFetch<{ ok: boolean; project: any }>('/api/magazine/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMagazineProject: (id: string) =>
    apiFetch<{ ok: boolean; project: any }>(`/api/magazine/projects/${encodeURIComponent(id)}`),

  deleteMagazineProject: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/magazine/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Contact & Newsletter
  submitContact: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) =>
    apiFetch<{ ok: boolean; id: number }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  subscribeNewsletter: (email: string) =>
    apiFetch<{ ok: boolean; email: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
};
