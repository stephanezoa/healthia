import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      }
    }
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: /^\/api\//i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
              networkTimeoutSeconds: 3
            }
          }
        ]
      },
      manifest: {
        name: "Healthia",
        short_name: "Healthia",
        description: "Plateforme médicale intelligente — Dossiers patients, rendez-vous, pharmacie et IA médicale",
        start_url: "/",
        display: "standalone",
        background_color: "#060B18",
        theme_color: "#060B18",
        orientation: "portrait-primary",
        lang: "fr",
        categories: ["medical", "health"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
        ],
        shortcuts: [
          { name: "Mon Dossier", short_name: "Dossier", description: "Voir mon dossier médical électronique", url: "/#/dme", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Mes RDV", short_name: "RDV", description: "Gérer mes rendez-vous médicaux", url: "/#/rdv", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Paiement", short_name: "Paiement", description: "Effectuer un paiement Mobile Money", url: "/#/paiement", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] }
        ]
      }
    })
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Split pages into separate lazy-loaded chunks
        manualChunks(id) {
          if (id.includes('/src/pages/')) {
            const name = id.split('/src/pages/')[1].replace('.js', '');
            return `page-${name}`;
          }
          if (id.includes('/src/js/')) {
            return 'core';
          }
        }
      }
    }
  }
})
