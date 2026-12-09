import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'

// Archivos de public/ que tambien se necesitan sin conexion
const PUBLICOS = ['manifest.webmanifest', 'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png']

// Genera sw.js a partir de pwa/sw.js con la lista de archivos del build (llevan hash en el nombre)
function serviceWorker(apiBase: string): Plugin {
  return {
    name: 'vendora-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const archivos = [...new Set(['index.html', ...PUBLICOS, ...Object.keys(bundle)])]
        .filter((f) => !f.endsWith('.map'))
        .sort()
      const version = createHash('sha256').update(archivos.join('\n')).digest('hex').slice(0, 12)
      const plantilla = readFileSync(fileURLToPath(new URL('./pwa/sw.js', import.meta.url)), 'utf8')
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: plantilla
          .replace('__VERSION__', version)
          .replace('__PRECACHE__', JSON.stringify(archivos))
          .replace('__API__', apiBase),
      })
    },
  }
}

// En desarrollo /api se redirige al backend (por defecto el del docker compose en :8085).
// En produccion el Nginx compartido sirve el front en una subruta (VITE_BASE, ej. /vendora-front/)
// y el API en otra (VITE_API_URL, ej. /vendora-back/api). Ambas se fijan al construir la imagen.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE || '/',
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), tailwindcss(), serviceWorker(env.VITE_API_URL || '/api')],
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
