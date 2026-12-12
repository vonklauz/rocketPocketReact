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
  build: {
    rollupOptions: {
      output: {
        // SPLIT (chore(build)): два vendor-чанка. Рантайм не меняется — чисто bundling-разделение.
        // charts: chart.js + react-chartjs-2 — ветка БЕЗ ИЗМЕНЕНИЙ первой попытки (193.88 kB).
        // react: react-экосистема + state-стек RTK — добирает main ниже 500 kB.
        manualChunks(id) {
          // charts — как в первой (откаченной) попытке, буквально:
          if (
            id.includes('node_modules') &&
            (id.includes('chart.js') || id.includes('react-chartjs-2'))
          ) {
            return 'charts';
          }
          // react: точный матчинг по границе пакета (Windows-пути приводим к '/').
          // Не матчит '@tanstack/react-form', 'react-chartjs-2' (уже в charts),
          // 'react-refresh' (dev-only), 'use-sync-external-store' и свои модули.
          const normalized = id.replace(/\\/g, '/');
          const vendorReact = [
            'react',
            'react-dom',
            'scheduler',
            'react-redux',
            'react-router',
            'react-router-dom',
            '@reduxjs/toolkit',
            'redux',
            'immer',
            'reselect',
          ];
          if (
            normalized.includes('node_modules') &&
            vendorReact.some(pkg => normalized.includes(`/node_modules/${pkg}/`))
          ) {
            return 'react';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['legacy/**', 'node_modules/**', 'dist/**'],
  },
});
