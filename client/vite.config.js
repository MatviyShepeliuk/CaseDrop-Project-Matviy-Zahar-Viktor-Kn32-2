// Налаштування Vite (Студент 3): у режимі розробки запити /api
// перенаправляються на Node.js-сервер (порт 3000).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } }
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 800 }
});
