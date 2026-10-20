import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
        headers: {
          'x-api-key': 'atgg_sec_gateway_2026',
          'x-atgg-internal-proxy': 'vite-internal-dev-tunnel'
        }
      },
      '/v1': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
        headers: {
          'x-api-key': 'atgg_sec_gateway_2026',
          'x-atgg-internal-proxy': 'vite-internal-dev-tunnel'
        }
      }
    }
  }
})
