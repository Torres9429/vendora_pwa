import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// En desarrollo /api se redirige al backend (por defecto el del docker compose en :8085).
// En produccion Nginx sirve el front y /api bajo el mismo dominio.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY || 'http://localhost:8085',
          changeOrigin: true,
        },
      },
    },
  }
})
