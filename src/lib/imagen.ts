/** Más grande que esto no se nota en un sticker de 512 px. */
const LADO_MAXIMO = 1024

/** Mira los primeros bytes: el nombre y la extensión muchas veces mienten. */
export async function tipoReal(archivo: File): Promise<string> {
  const bytes = new Uint8Array(await archivo.slice(0, 16).arrayBuffer())
  const texto = String.fromCharCode(...bytes)
  if (texto.startsWith('GIF8')) return 'image/gif'
  if (texto.startsWith('RIFF') && texto.slice(8, 12) === 'WEBP') return 'image/webp'
  if (texto.slice(4, 8) === 'ftyp') {
    const marca = texto.slice(8, 12)
    if (/^avi[fs]$/.test(marca)) return 'image/avif'
    if (/^(hei|hev|mif1|msf1)/.test(marca)) return 'image/heic'
    return archivo.type.startsWith('video/') ? archivo.type : 'video/mp4'
  }
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'video/webm'
  return archivo.type
}

async function esAnimada(archivo: File) {
  if (!/gif|webp/.test(archivo.type) || !('ImageDecoder' in window)) return false
  try {
    const decodificador = new ImageDecoder({ data: await archivo.arrayBuffer(), type: archivo.type })
    try {
      await Promise.all([decodificador.tracks.ready, decodificador.completed])
      return (decodificador.tracks.selectedTrack?.frameCount ?? 1) > 1
    } finally {
      decodificador.close()
    }
  } catch {
    return false
  }
}

/** Abre lo que createImageBitmap no acepta pero una etiqueta <img> sí, como los SVG. */
function conEtiqueta(archivo: File) {
  return new Promise<HTMLImageElement>((resolver, fallar) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => { resolver(img); setTimeout(() => URL.revokeObjectURL(url), 10_000) }
    img.onerror = () => { URL.revokeObjectURL(url); fallar(new Error('imagen ilegible')) }
    img.src = url
  })
}

async function abrir(archivo: File) {
  try {
    return await createImageBitmap(archivo)
  } catch { /* probamos de otra forma */ }
  if (archivo.type === 'image/heic') {
    try {
      // Fotos de iPhone: fuera de Safari hace falta un decodificador aparte.
      const { heicTo } = await import('heic-to')
      return await heicTo({ blob: archivo, type: 'bitmap' })
    } catch { /* última opción abajo */ }
  }
  return conEtiqueta(archivo)
}

/**
 * Deja la imagen lista para usar: las animadas quedan como están y el resto pasa a un PNG
 * que después no puede fallar. Tira un error si no hay forma de leerla.
 */
export async function prepararImagen(archivo: File): Promise<File> {
  if (await esAnimada(archivo)) return archivo
  const imagen = await abrir(archivo)
  const ancho = imagen.width || LADO_MAXIMO
  const alto = imagen.height || LADO_MAXIMO
  const escala = archivo.type === 'image/svg+xml' ? LADO_MAXIMO / Math.max(ancho, alto) : Math.min(1, LADO_MAXIMO / Math.max(ancho, alto))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.max(1, Math.round(ancho * escala))
  lienzo.height = Math.max(1, Math.round(alto * escala))
  const ctx = lienzo.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  if (imagen instanceof ImageBitmap) imagen.close()
  const png = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/png'))
  if (!png) throw new Error('no se pudo convertir')
  return new File([png], archivo.name, { type: 'image/png' })
}
