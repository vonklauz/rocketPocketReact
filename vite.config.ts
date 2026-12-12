/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Слои FSD: app → pages → widgets → features → entities → shared.
// Алиасы дублируются в tsconfig.app.json (+ tsconfig.node.json для самого конфига).
const aliases = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
  '@app': fileURLToPath(new URL('./src/app', import.meta.url)),
  '@pages': fileURLToPath(new URL('./src/pages', import.meta.url)),
  '@widgets': fileURLToPath(new URL('./src/widgets', import.meta.url)),
  '@features': fileURLToPath(new URL('./src/features', import.meta.url)),
  '@entities': fileURLToPath(new URL('./src/entities', import.meta.url)),
  '@shared': fileURLToPath(new URL('./src/shared', import.meta.url)),
} as const;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: aliases,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['legacy/**', 'node_modules/**', 'dist/**'],
  },
});
