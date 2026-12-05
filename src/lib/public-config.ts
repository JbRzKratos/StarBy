import { getRuntimeApiBase } from './api';

export interface PublicStoreConfig {
  siteUrl: string;
  r2PublicUrl: string;
  whatsappNumber: string;
  tawktoPropertyId: string;
  tawktoWidgetId: string;
  razorpayKeyId: string;
  razorpayConfigured: boolean;
  storeName: string;
  contactEmail: string;
}

export const DEFAULT_PUBLIC_CONFIG: PublicStoreConfig = {
  siteUrl: 'https://fregorostudios.com',
  r2PublicUrl: 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev',
  whatsappNumber: '918680991921',
  tawktoPropertyId: '',
  tawktoWidgetId: 'default',
  razorpayKeyId: '',
  razorpayConfigured: false,
  storeName: 'Fregoro Studios',
  contactEmail: 'fregorostudios@gmail.com',
};

const STORAGE_KEY = 'fregoro_public_config_v1';
let memoryConfig: PublicStoreConfig | null = null;
let inflightPromise: Promise<PublicStoreConfig> | null = null;

export function getCachedPublicConfig(): PublicStoreConfig {
  if (memoryConfig) return memoryConfig;
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PublicStoreConfig>;
        memoryConfig = { ...DEFAULT_PUBLIC_CONFIG, ...parsed };
        return memoryConfig;
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return DEFAULT_PUBLIC_CONFIG;
}

export async function loadPublicConfig(): Promise<PublicStoreConfig> {
  if (typeof window === 'undefined') return DEFAULT_PUBLIC_CONFIG;
  if (memoryConfig?.razorpayKeyId || memoryConfig?.tawktoPropertyId) {
    return memoryConfig;
  }
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch(`${getRuntimeApiBase()}/api/config/public`)
    .then(async (res) => {
      if (!res.ok) return getCachedPublicConfig();
      const data = (await res.json()) as Partial<PublicStoreConfig>;
      const merged: PublicStoreConfig = {
        ...DEFAULT_PUBLIC_CONFIG,
        ...data,
        whatsappNumber: (data.whatsappNumber || DEFAULT_PUBLIC_CONFIG.whatsappNumber).replace(/[^0-9]/g, ''),
        r2PublicUrl: (data.r2PublicUrl || DEFAULT_PUBLIC_CONFIG.r2PublicUrl).replace(/\/+$/, ''),
      };
      memoryConfig = merged;
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore quota errors
      }
      return merged;
    })
    .catch(() => getCachedPublicConfig())
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}
