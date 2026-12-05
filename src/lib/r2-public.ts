import { getCachedPublicConfig } from './public-config';

const DEFAULT_R2_PUBLIC_URL = 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';

function getBaseR2Url(): string {
  return (getCachedPublicConfig().r2PublicUrl || DEFAULT_R2_PUBLIC_URL).replace(/\/+$/, '');
}

export function getR2PublicUrl(objectKey: string): string {
  const cleanKey = String(objectKey || '').replace(/^\/+/, '');
  return `${getBaseR2Url()}/${cleanKey}`;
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
  return `${getBaseR2Url()}/${cleanPath}`;
}
