/** Same-origin images can also be composed into a canvas when public R2 has no CORS headers. */
export function wallPreviewImageUrl(url: string) {
  return /^https?:\/\//i.test(url) ? `/api/wall-studio/image?src=${encodeURIComponent(url)}` : url;
}
