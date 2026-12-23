import { randomBytes } from 'node:crypto'
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'

const CARPETA = path.resolve(process.env.STICKERS_DIR ?? 'data/stickers')
const DIA = 24 * 60 * 60 * 1000
const VENCE = 7 * DIA
const MAX_ARCHIVO = 3 * 1024 * 1024
const MAX_TOTAL = 500 * 1024 * 1024
const MAX_POR_HORA = 30

const subidas = new Map<string, number[]>()

function responder(res: ServerResponse, codigo: number, datos: unknown) {
  res.writeHead(codigo, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(datos))
}

function ipDe(req: IncomingMessage) {
  // Solo confiamos en X-Forwarded-For si nos dicen que hay un proxy adelante.
  const reenviada = req.headers['x-forwarded-for']
  if (process.env.TRUST_PROXY && reenviada) return String(reenviada).split(',').at(-1)!.trim()
  return req.socket.remoteAddress ?? '?'
}

function superaLimite(ip: string) {
  const ahora = Date.now()
  for (const [clave, tiempos] of subidas) {
    const vigentes = tiempos.filter((t) => ahora - t < DIA / 24)
    if (vigentes.length) subidas.set(clave, vigentes)
    else subidas.delete(clave)
  }
  const previas = subidas.get(ip) ?? []
  if (previas.length >= MAX_POR_HORA) return true
  subidas.set(ip, [...previas, ahora])
  return false
}

/** Borra los stickers vencidos y devuelve cuánto ocupan los que quedan. */
async function limpiar() {
  let total = 0
  for (const nombre of await readdir(CARPETA)) {
    if (!/^[\w-]{12}\.mp4$/.test(nombre)) continue
    const ruta = path.join(CARPETA, nombre)
    const info = await stat(ruta)
    if (Date.now() - info.mtimeMs > VENCE) await unlink(ruta)
    else total += info.size
  }
  return total
}

async function leerCuerpo(req: IncomingMessage) {
  const partes: Buffer[] = []
  let largo = 0
  for await (const parte of req) {
    largo += parte.length
    if (largo > MAX_ARCHIVO) return null
    partes.push(parte)
  }
  return Buffer.concat(partes)
}

async function guardar(req: IncomingMessage, res: ServerResponse) {
  // Exigir este tipo evita que otra web suba archivos con un formulario común.
  if (req.headers['content-type'] !== 'video/mp4') return responder(res, 415, { error: 'Solo se aceptan stickers MP4.' })
  if (superaLimite(ipDe(req))) return responder(res, 429, { error: 'Creaste muchos enlaces seguidos. Probá de nuevo en una hora.' })
  const datos = await leerCuerpo(req)
  if (!datos) {
    res.setHeader('Connection', 'close')
    return responder(res, 413, { error: 'El sticker pesa demasiado.' })
  }
  if (datos.subarray(4, 8).toString('latin1') !== 'ftyp') return responder(res, 415, { error: 'El archivo no es un MP4 válido.' })
  await mkdir(CARPETA, { recursive: true })
  if ((await limpiar()) + datos.length > MAX_TOTAL) return responder(res, 507, { error: 'No queda lugar para más enlaces por ahora.' })
  const id = randomBytes(9).toString('base64url')
  await writeFile(path.join(CARPETA, `${id}.mp4`), datos)
  responder(res, 201, { id })
}

async function entregar(id: string, res: ServerResponse) {
  const ruta = path.join(CARPETA, `${id}.mp4`)
  try {
    const info = await stat(ruta)
    if (Date.now() - info.mtimeMs > VENCE) throw new Error('vencido')
    const datos = await readFile(ruta)
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': datos.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    })
    res.end(datos)
  } catch {
    responder(res, 404, { error: 'Este sticker no existe o ya venció.' })
  }
}

/** Atiende /api/*. Devuelve false si la ruta no es suya. */
export async function atenderApi(req: IncomingMessage, res: ServerResponse) {
  const ruta = (req.url ?? '').split('?')[0]
  if (!ruta.startsWith('/api/')) return false
  try {
    const id = /^\/api\/stickers\/([\w-]{12})$/.exec(ruta)?.[1]
    if (req.method === 'GET' && ruta === '/api/estado') responder(res, 200, { enlaces: true })
    else if (req.method === 'POST' && ruta === '/api/stickers') await guardar(req, res)
    else if (req.method === 'GET' && id) await entregar(id, res)
    else responder(res, 404, { error: 'No encontrado.' })
  } catch (error) {
    console.error(error)
    if (!res.headersSent) responder(res, 500, { error: 'Falló el servidor. Probá de nuevo.' })
  }
  return true
}
