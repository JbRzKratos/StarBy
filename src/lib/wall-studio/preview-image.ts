import { R2_PUBLIC_URL } from '@/lib/api';

/**
 * Resolve external poster URLs to same-origin proxied paths (`/posters/...` etc. via
 * Vite proxy locally or Cloudflare Pages Functions in prod) so `<canvas>` capture
 * and previews work without R2 CORS failures or requiring a separate API process.
 */
export function wallPreviewImageUrl(url: string) {
  if (url.startsWith(`${R2_PUBLIC_URL}/posters/`) || url.startsWith(`${R2_PUBLIC_URL}/single-posters/`)) {
    return url.slice(R2_PUBLIC_URL.length);
  }
  return /^https?:\/\//i.test(url) ? `/api/wall-studio/image?src=${encodeURIComponent(url)}` : url;
}
