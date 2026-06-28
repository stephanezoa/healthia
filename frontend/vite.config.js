import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      }
    }
  },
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
