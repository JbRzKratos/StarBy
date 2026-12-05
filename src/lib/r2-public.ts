import { R2_PUBLIC_URL } from '@/lib/api';

export function getR2PublicUrl(objectKey: string): string {
  const cleanKey = String(objectKey || '').replace(/^\/+/, '');
  return `${R2_PUBLIC_URL}/${cleanKey}`;
}

export function getR2AssetUrl(assetPath: string): string {
  if (!assetPath) return '';
  if (
    assetPath.startsWith('http://') ||
    assetPath.startsWith('https://') ||
    assetPath.startsWith('data:') ||
    assetPath.startsWith('blob:')
  ) {
    return assetPath;
  }
  const cleanPath = assetPath.replace(/^\/+/, '');
  return `${R2_PUBLIC_URL}/${cleanPath}`;
}
