import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import u1webcore from 'u1webcore/astro';
import { fileURLToPath } from 'node:url';

function adminSpaFallbackPlugin() {
  const rewrite = (req) => {
    const raw = req.url || '';
    const pathname = raw.split('?')[0];
    if (
      (pathname === '/admin' || pathname.startsWith('/admin/')) &&
      !pathname.startsWith('/admin/assets/') &&
      !/\.[a-zA-Z0-9]+$/.test(pathname)
    ) {
      req.url = '/admin/index.html';
    }
  };
  return {
    name: 'admin-spa-fallback',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewrite(req);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        rewrite(req);
        next();
      });
    },
  };
}

const R2_PUBLIC_URL =
  process.env.PUBLIC_R2_PUBLIC_URL ||
  'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';
const API_SERVER_URL = process.env.PUBLIC_API_URL || 'http://localhost:4000';

const proxyConfig = {
  '/api': {
    target: API_SERVER_URL,
    changeOrigin: true,
  },
  '/plain-mockups': {
    target: R2_PUBLIC_URL,
    changeOrigin: true,
  },
  '/clothing-designs': {
    target: R2_PUBLIC_URL,
    changeOrigin: true,
  },
  '/posters': {
    target: R2_PUBLIC_URL,
    changeOrigin: true,
  },
  '/single-posters': {
    target: R2_PUBLIC_URL,
    changeOrigin: true,
  },
};

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://fregorostudios.com',
  output: 'static',
  integrations: [react(), u1webcore()],
  vite: {
    plugins: [tailwindcss(), adminSpaFallbackPlugin()],
    resolve: {
      alias: {
        'next/link': fileURLToPath(new URL('./src/lib/shims/next-link.tsx', import.meta.url)),
        'next/image': fileURLToPath(new URL('./src/lib/shims/next-image.tsx', import.meta.url)),
        'next/navigation': fileURLToPath(new URL('./src/lib/shims/next-navigation.ts', import.meta.url)),
        'next/dynamic': fileURLToPath(new URL('./src/lib/shims/next-dynamic.tsx', import.meta.url)),
        'next/script': fileURLToPath(new URL('./src/lib/shims/next-script.tsx', import.meta.url)),
      },
    },
    server: { proxy: proxyConfig },
    preview: { proxy: proxyConfig },
  },
});
