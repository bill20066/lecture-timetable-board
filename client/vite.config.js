import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server on port 5173 that proxies /api to the Express server on port 5000,
// so the browser sees one address and there are no CORS problems.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
});
