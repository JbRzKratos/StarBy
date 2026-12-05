import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const R2_PUBLIC_URL =
  process.env.PUBLIC_R2_PUBLIC_URL || 'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';
const API_TARGET = process.env.PUBLIC_API_URL || 'http://localhost:4000';

export default defineConfig({
  base: '/admin/',
  envPrefix: ['VITE_', 'PUBLIC_'],
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: '../public/admin',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5174,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/posters': { target: R2_PUBLIC_URL, changeOrigin: true },
      '/single-posters': { target: R2_PUBLIC_URL, changeOrigin: true },
      '/plain-mockups': { target: R2_PUBLIC_URL, changeOrigin: true },
      '/clothing-designs': { target: R2_PUBLIC_URL, changeOrigin: true },
      '/templates': { target: R2_PUBLIC_URL, changeOrigin: true },
    },
  },
});
