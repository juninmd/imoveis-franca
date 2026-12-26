/// <reference types="vitest" />
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        lang: 'pt-BR',
        name: 'Imóveis Franca',
        short_name: 'Imóveis Franca',
        description: 'Encontre os melhores imóveis em Franca',
        theme_color: '#1d4ed8',
        background_color: '#1d4ed8',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ]
      }
    })
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/healthz': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  build: {
    // Vite 8 (Rolldown) removeu o `manualChunks` em forma de objeto: os mesmos dois chunks
    // agora saem de `codeSplitting.groups` (inclui as dependencias diretas de cada pacote).
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|framer-motion|motion-dom|motion-utils|react-virtuoso|@tanstack[\\/](react-query|query-core))[\\/]/,
            },
            {
              name: 'ui',
              test: /node_modules[\\/](lucide-react|clsx|tailwind-merge)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/components/FilterSidebar.tsx',
        'src/components/HeroSearch.tsx',
        'src/components/PropertyCard.tsx',
      ],
      thresholds: {
        lines: 100,
        functions: 100,
        branches: 99,
        statements: 100
      }
    }
  }
})
