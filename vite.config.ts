import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5175,
    strictPort: true,
    watch: {
      ignored: ['**/data/**', '**/tests/**', '**/server/**', '**/docs/**']
    },
    proxy: {
      '/api': {
        target: 'http://localhost:4100',
        changeOrigin: true
      },
      '/ws': {
        target: 'ws://localhost:4100',
        ws: true
      }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
