import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const API = process.env.VITE_PROXY_TARGET ?? 'http://localhost:3001'

// The invite emails link to APP_URL (http://localhost:3000), so dev runs on 3000.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': { target: API, changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') },
      '/socket.io': { target: API, ws: true, changeOrigin: true },
    },
  },
})
