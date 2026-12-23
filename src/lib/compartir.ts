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

/**
 * Manda el video con un mensaje. En el celular abre el menú de compartir con los dos juntos;
 * donde no se puede, descarga el video y abre WhatsApp con el mensaje escrito.
 */
export async function mandarPorWhatsApp(video: File, url: string): Promise<'compartido' | 'cancelado' | 'adjuntar'> {
  // En tu computadora la dirección es localhost y no le sirve a nadie más.
  const invitacion = esLocal() ? '' : ` Podés hacer el tuyo acá: ${location.origin}`
  const text = `¡Hola! Hice este video en StikSound para usarlo como sticker con sonido.${invitacion}`
  if (navigator.canShare?.({ files: [video], text })) {
    try {
      await navigator.share({ files: [video], text })
      return 'compartido'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelado'
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  descargar(url, video.name)
  return 'adjuntar'
}

export const esLocal = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
