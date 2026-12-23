import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, type Connect, type Plugin } from 'vite'
import { atenderApi } from './server/stickers.ts'

const api: Connect.NextHandleFunction = async (req, res, next) => {
  if (!(await atenderApi(req, res))) next()
}

/** La misma API de enlaces que usa el servidor de producción, dentro de Vite. */
const enlaces: Plugin = {
  name: 'stiksound-enlaces',
  configureServer: (servidor) => void servidor.middlewares.use(api),
  configurePreviewServer: (servidor) => void servidor.middlewares.use(api),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    enlaces,
  ],
  // Se cargan recién al usarlas; sin esto Vite recarga la página la primera vez.
  optimizeDeps: { include: ['mediabunny', '@mediabunny/aac-encoder', 'heic-to'] },
  server: { watch: { ignored: ['**/data/**', '**/_version_anterior/**'] } },
})
