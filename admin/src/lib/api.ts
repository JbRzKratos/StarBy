export const AUTH_TOKEN_KEY = 'fregoro_auth_token';

export function getApiBase(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  const configured = (env.VITE_API_URL || env.PUBLIC_API_URL)?.replace(/\/+$/, '');
  const isLocalConfigured = Boolean(
    configured && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(configured),
  );
  if (typeof window !== 'undefined') {
    const h = window.location.hostname.toLowerCase();
    const isLocalPage = h === 'localhost' || h === '127.0.0.1';
    if (!isLocalPage) {
      if (
        h === 'fregorostudios.com' ||
        h.endsWith('.fregorostudios.com') ||
        h.endsWith('.fregorostudios.pages.dev') ||
        h === 'fregorostudios.pages.dev'
      ) {
        return '';
      }
      return configured && !isLocalConfigured ? configured : '';
    }
    return configured || 'http://localhost:4000';
  }
  return configured || '';
}

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

export class AdminApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AdminApiError';
  }
}

export async function adminFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      ...init,
      headers,
    });
  } catch (err) {
    throw new AdminApiError(0, err instanceof Error ? err.message : 'Network error');
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : await res.text();

  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && ('error' in data || 'message' in data)
        ? String((data as any).error || (data as any).message)
        : `HTTP ${res.status}`;
    throw new AdminApiError(res.status, msg);
  }

  return data as T;
}

export interface AdminUser {
  id: number | string;
  email: string;
  fullName: string;
  phone: string;
  role: 'ADMIN' | 'STAFF' | 'CUSTOMER';
  isAdmin: boolean;
  isStaff: boolean;
}

export const adminApi = {
  login: (email: string, password: string) =>
    adminFetch<{ ok: boolean; token: string; user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => adminFetch('/api/auth/logout', { method: 'POST' }),
  getMe: () => adminFetch<{ ok: boolean; user: AdminUser }>('/api/admin/me'),

  getDashboard: () => adminFetch('/api/admin/dashboard'),
  getAnalytics: () => adminFetch('/api/admin/analytics'),
  getStorageStats: () => adminFetch('/api/admin/storage/stats'),
  clearStorage: () => adminFetch('/api/admin/storage/clear', { method: 'DELETE' }),

  getOrders: () => adminFetch<{ orders: any[] }>('/api/admin/orders'),
  getOrder: (id: string) => adminFetch<{ order: any }>(`/api/admin/orders/${encodeURIComponent(id)}`),
  updateOrderStatus: (id: string, status: string, note?: string) =>
    adminFetch(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  updateOrderNotes: (id: string, notes: string) =>
    adminFetch(`/api/admin/orders/${encodeURIComponent(id)}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    }),
  updateOrderTracking: (id: string, tracking: { carrier: string; trackingNumber: string; trackingUrl: string }) =>
    adminFetch(`/api/admin/orders/${encodeURIComponent(id)}/tracking`, {
      method: 'PATCH',
      body: JSON.stringify(tracking),
    }),

  getProducts: () => adminFetch<{ products: any[]; categories: any[] }>('/api/admin/products'),
  getProduct: (id: string) =>
    adminFetch<{ product: any; categories: any[] }>(`/api/admin/products/${encodeURIComponent(id)}`),
  createProduct: (data: any) =>
    adminFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: string, data: any) =>
    adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: string) =>
    adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  updateProductPrice: (id: string, basePrice: number, syncVariants = false) =>
    adminFetch(`/api/admin/products/${encodeURIComponent(id)}/price`, {
      method: 'PATCH',
      body: JSON.stringify({ basePrice, syncVariants }),
    }),
  updateProductName: (id: string, name: string) =>
    adminFetch(`/api/admin/products/${encodeURIComponent(id)}/name`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  updateProductSizePricing: (id: string, sizePrices: any, sizeStock: any) =>
    adminFetch(`/api/admin/products/${encodeURIComponent(id)}/size-pricing`, {
      method: 'PATCH',
      body: JSON.stringify({ sizePrices, sizeStock }),
    }),
  batchUpdatePrice: (categorySlug: string | string[], newBasePrice: number, syncVariants = true) =>
    adminFetch('/api/admin/products/batch-price', {
      method: 'POST',
      body: JSON.stringify({ categorySlug, newBasePrice, syncVariants }),
    }),

  createVariant: (productId: string, data: any) =>
    adminFetch(`/api/admin/products/${encodeURIComponent(productId)}/variants`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateVariant: (variantId: string, data: any) =>
    adminFetch(`/api/admin/variants/${encodeURIComponent(variantId)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  updateVariantStock: (variantId: string, payload: { inStock?: boolean; stockQuantity?: number }) =>
    adminFetch(`/api/admin/variants/${encodeURIComponent(variantId)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteVariant: (variantId: string) =>
    adminFetch(`/api/admin/variants/${encodeURIComponent(variantId)}`, { method: 'DELETE' }),

  getCategories: () => adminFetch<{ categories: any[] }>('/api/admin/categories'),
  createCategory: (data: any) =>
    adminFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: string, data: any) =>
    adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteCategory: (id: string) =>
    adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getCustomers: () => adminFetch<{ customers: any[] }>('/api/admin/customers'),
  getCustomer: (id: string) => adminFetch<{ customer: any }>(`/api/admin/customers/${encodeURIComponent(id)}`),
  updateCustomerNotes: (id: string, notes: string) =>
    adminFetch(`/api/admin/customers/${encodeURIComponent(id)}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    }),

  getBulkOrders: () => adminFetch<{ orders: any[] }>('/api/admin/bulk-orders'),
  getBulkOrder: (id: string) => adminFetch<{ request: any }>(`/api/admin/bulk-orders/${encodeURIComponent(id)}`),
  updateBulkOrder: (id: string, data: { status?: string; adminNotes?: string; note?: string }) =>
    adminFetch(`/api/admin/bulk-orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  createBulkQuote: (id: string, data: any) =>
    adminFetch(`/api/admin/bulk-orders/${encodeURIComponent(id)}/quote`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  sendBulkMessage: (id: string, message: string) =>
    adminFetch(`/api/admin/bulk-orders/${encodeURIComponent(id)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  retryBulkEmail: (id: string) =>
    adminFetch(`/api/admin/bulk-orders/${encodeURIComponent(id)}/retry-email`, { method: 'POST' }),

  getContactSubmissions: () => adminFetch<{ submissions: any[] }>('/api/admin/contact'),
  updateContactStatus: (id: string, status: string) =>
    adminFetch(`/api/admin/contact/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteContact: (id: string) =>
    adminFetch(`/api/admin/contact/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  retryContactEmail: (id: string) =>
    adminFetch(`/api/admin/contact/${encodeURIComponent(id)}/retry-email`, { method: 'POST' }),

  getCoupons: () => adminFetch<{ coupons: any[] }>('/api/admin/coupons'),
  createCoupon: (data: any) =>
    adminFetch('/api/admin/coupons', { method: 'POST', body: JSON.stringify(data) }),
  updateCoupon: (id: string, data: any) =>
    adminFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteCoupon: (id: string) =>
    adminFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getLimitedEditions: () => adminFetch<{ products: any[]; editions: any[] }>('/api/admin/limited-edition'),
  saveLimitedEdition: (data: any) =>
    adminFetch('/api/admin/limited-edition', { method: 'POST', body: JSON.stringify(data) }),
  toggleLimitedEdition: (id: string, enabled: boolean) =>
    adminFetch(`/api/admin/limited-edition/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    }),
  deleteLimitedEdition: (id: string) =>
    adminFetch(`/api/admin/limited-edition/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getMagazines: () =>
    adminFetch<{ templates: any[]; savedCount: number; catalogueCount: number; projects: any[] }>(
      '/api/admin/magazines',
    ),
  saveMagazineTemplate: (data: any) =>
    adminFetch('/api/admin/magazine-templates', { method: 'POST', body: JSON.stringify(data) }),
  uploadMagazineAsset: (formData: FormData) =>
    adminFetch<{ url: string }>('/api/admin/magazine-templates/upload', {
      method: 'POST',
      body: formData,
    }),

  getWallLayouts: () => adminFetch<{ success: boolean; layouts: any[] }>('/api/wall-studio/layouts'),
  saveWallLayout: (layout: any) =>
    adminFetch<{ success: boolean; layout: any; message?: string }>('/api/wall-studio/layouts', {
      method: 'POST',
      body: JSON.stringify(layout),
    }),

  getStaff: () => adminFetch<{ staff: any[] }>('/api/admin/staff'),
  promoteStaff: (email: string) =>
    adminFetch('/api/admin/staff/promote', { method: 'POST', body: JSON.stringify({ email }) }),
  setUserRole: (id: string, role: 'CUSTOMER' | 'STAFF' | 'ADMIN') =>
    adminFetch(`/api/admin/staff/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  getSettings: () => adminFetch<{ settings: any; shippingZones: any[] }>('/api/admin/settings'),
  updateSettings: (data: any) =>
    adminFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(data) }),
  createShippingZone: (data: any) =>
    adminFetch('/api/admin/shipping-zones', { method: 'POST', body: JSON.stringify(data) }),
  deleteShippingZone: (id: string) =>
    adminFetch(`/api/admin/shipping-zones/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
