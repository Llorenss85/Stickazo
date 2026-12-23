import { ErrorSticker } from './sticker'

export function descargar(url: string, nombre: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
}

/** ¿Hay un servidor que guarde los enlaces? En un hosting estático la respuesta es no. */
export async function hayEnlaces() {
  try {
    const r = await fetch('/api/estado')
    return r.ok && (await r.json()).enlaces === true
  } catch {
    return false
  }
}

export async function crearEnlace(sticker: Blob) {
  const r = await fetch('/api/stickers', { method: 'POST', headers: { 'Content-Type': 'video/mp4' }, body: sticker }).catch(() => null)
  const datos = await r?.json().catch(() => null)
  if (!r?.ok || !datos?.id) throw new ErrorSticker(datos?.error ?? 'No pude crear el enlace. Revisá tu conexión y probá de nuevo.')
  return `${location.origin}/s/${datos.id}`
}

export async function traerSticker(id: string) {
  const r = await fetch(`/api/stickers/${encodeURIComponent(id)}`)
  if (!r.ok || r.headers.get('content-type') !== 'video/mp4') throw new ErrorSticker('Este sticker no existe o ya venció.')
  return r.blob()
}

export const esLocal = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
