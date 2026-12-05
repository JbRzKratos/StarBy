const R2_PUBLIC_URL =
  ((typeof import.meta !== 'undefined'
    ? ((import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.PUBLIC_R2_PUBLIC_URL as string | undefined)
    : undefined)?.replace(/\/+$/, '')) ||
  'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';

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
