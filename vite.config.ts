import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  define: { __BUILT__: JSON.stringify(new Date().toISOString()) },
  // The browser stores data per address, port included, so the ports are fixed:
  // 5180 holds the real stats, 5181 is a scratch copy for development.
  server: { port: 5181, strictPort: true },
  preview: { port: 5180, strictPort: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'HBVB Stats',
        short_name: 'HBVB Stats',
        display: 'standalone',
        background_color: '#420d17',
        theme_color: '#420d17',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          // Android crops this one to a circle or other shape, so the logo sits well inside.
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
