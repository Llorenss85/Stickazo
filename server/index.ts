// Servidor de producción: entrega la página compilada (dist) y la API de enlaces.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { atenderApi } from './stickers.ts'

const DIST = path.resolve(import.meta.dirname, '../dist')
const PUERTO = Number(process.env.PORT ?? 3000)
const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
}

createServer(async (req, res) => {
  if (await atenderApi(req, res)) return
  try {
    const pedido = decodeURIComponent((req.url ?? '/').split('?')[0])
    const ruta = path.join(DIST, pedido)
    const esArchivo = path.extname(pedido) !== '' && ruta.startsWith(DIST + path.sep)
    const archivo = esArchivo ? ruta : path.join(DIST, 'index.html')
    const datos = await readFile(archivo)
    res.writeHead(200, {
      'Content-Type': TIPOS[path.extname(archivo)] ?? 'application/octet-stream',
      'Cache-Control': pedido.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(datos)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('No encontrado')
  }
}).listen(PUERTO, () => console.log(`StikSound en http://localhost:${PUERTO}`))
