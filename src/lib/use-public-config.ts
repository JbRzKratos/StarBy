import { useEffect, useState } from 'react';
import {
  getCachedPublicConfig,
  loadPublicConfig,
  type PublicStoreConfig,
} from './public-config';

export function usePublicConfig(): PublicStoreConfig {
  const [config, setConfig] = useState<PublicStoreConfig>(() => getCachedPublicConfig());

  useEffect(() => {
    let active = true;
    loadPublicConfig().then((resolved) => {
      if (active) setConfig(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  return config;
}
