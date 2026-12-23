import type { Input } from 'mediabunny'
import { prepararImagen, tipoReal } from './imagen'

export const LADO = 512
export const MAX_SEGUNDOS = 5
const FPS = 20
const MUESTREO = 48000

export type Encuadre = 'completo' | 'recortar'

export interface Medio {
  archivo: File
  url: string
  tipo: 'imagen' | 'video'
  duracion: number
  tieneSonido: boolean
}

export interface Musica {
  archivo: File
  url: string
  duracion: number
}

export interface Opciones {
  medio: Medio
  musica: Musica | null
  /** De 0 a 1. En 0 ese sonido no entra en la mezcla. */
  volumenVideo: number
  volumenMusica: number
  inicioVideo: number
  duracion: number
  encuadre: Encuadre
  fondo: string
  alAvanzar: (fraccion: number) => void
}

/** Error con un mensaje pensado para mostrarle a la persona. */
export class ErrorSticker extends Error {}

const cargar = () => import('mediabunny')

async function conInput<T>(archivo: File, usar: (input: Input) => Promise<T>) {
  const { Input, BlobSource, ALL_FORMATS } = await cargar()
  const input = new Input({ source: new BlobSource(archivo), formats: ALL_FORMATS })
  try {
    return await usar(input)
  } finally {
    input.dispose()
  }
}

export async function leerMedio(original: File): Promise<Medio> {
  const archivo = new File([original], original.name, { type: await tipoReal(original) })
  if (!archivo.type.startsWith('video/')) {
    const imagen = await prepararImagen(archivo).catch(() => null)
    if (!imagen) throw new ErrorSticker('Esa imagen está dañada o tiene un formato raro. Si es la única que tenés, abrila, sacale una captura de pantalla y subí la captura.')
    return { archivo: imagen, url: URL.createObjectURL(imagen), tipo: 'imagen', duracion: 0, tieneSonido: false }
  }
  const datos = await conInput(archivo, async (input) => {
    const video = await input.getPrimaryVideoTrack()
    if (!video || !(await video.canDecode())) return null
    const audio = await input.getPrimaryAudioTrack()
    return { duracion: await video.computeDuration(), tieneSonido: !!audio && (await audio.canDecode()) }
  }).catch(() => null)
  if (!datos) throw new ErrorSticker('Este navegador no puede leer ese video. Probá con un MP4 común o abrí la página en Chrome.')
  return { archivo, url: URL.createObjectURL(archivo), tipo: 'video', ...datos }
}

export async function leerMusica(archivo: File): Promise<Musica> {
  const duracion = await conInput(archivo, async (input) => {
    const audio = await input.getPrimaryAudioTrack()
    return audio && (await audio.canDecode()) ? await audio.computeDuration() : 0
  }).catch(() => 0)
  if (!duracion) throw new ErrorSticker('No pude abrir ese audio. Probá con MP3, M4A, WAV u OGG.')
  return { archivo, url: URL.createObjectURL(archivo), duracion }
}

interface Sonido { archivo: File; inicio: number; volumen: number }

/** Mezcla los sonidos en estéreo, con un cierre suave para que no corte de golpe. */
async function mezclar(sonidos: Sonido[], duracion: number) {
  const { AudioBufferSink } = await cargar()
  const contexto = new OfflineAudioContext(2, Math.ceil(duracion * MUESTREO), MUESTREO)
  const salida = contexto.createGain()
  salida.gain.setValueAtTime(1, Math.max(0, duracion - 0.08))
  salida.gain.linearRampToValueAtTime(0, duracion)
  salida.connect(contexto.destination)
  for (const { archivo, inicio, volumen } of sonidos) {
    const nivel = contexto.createGain()
    nivel.gain.value = volumen
    nivel.connect(salida)
    await conInput(archivo, async (input) => {
      const pista = await input.getPrimaryAudioTrack()
      if (!pista) throw new ErrorSticker('Ese archivo no tiene sonido.')
      for await (const { buffer, timestamp } of new AudioBufferSink(pista).buffers(inicio, inicio + duracion)) {
        const nodo = contexto.createBufferSource()
        nodo.buffer = buffer
        nodo.connect(nivel)
        const cuando = timestamp - inicio
        nodo.start(Math.max(0, cuando), Math.max(0, -cuando))
      }
    })
  }
  const mezcla = await contexto.startRendering()
  // Dos sonidos fuertes sumados pueden saturar: si se pasan, bajamos todo parejo.
  const canales = [mezcla.getChannelData(0), mezcla.getChannelData(1)]
  let pico = 0
  for (const canal of canales) for (const muestra of canal) pico = Math.max(pico, Math.abs(muestra))
  if (pico > 1) for (const canal of canales) for (let i = 0; i < canal.length; i++) canal[i] /= pico
  return mezcla
}

type Dibujar = (fuente: CanvasImageSource, ancho: number, alto: number) => void

async function* cuadrosDeVideo(archivo: File, inicio: number, tiempos: number[], dibujar: Dibujar) {
  const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await cargar()
  const input = new Input({ source: new BlobSource(archivo), formats: ALL_FORMATS })
  try {
    const pista = await input.getPrimaryVideoTrack()
    if (!pista) throw new ErrorSticker('Ese archivo no tiene video.')
    // Nunca pedimos un instante anterior al primer cuadro: devolvería vacío.
    const primero = await pista.getFirstTimestamp()
    const sink = new CanvasSink(pista, { poolSize: 2 })
    for await (const cuadro of sink.canvasesAtTimestamps(tiempos.map((t) => Math.max(primero, inicio + t)))) {
      if (cuadro) dibujar(cuadro.canvas, cuadro.canvas.width, cuadro.canvas.height)
      yield
    }
  } finally {
    input.dispose()
  }
}

async function* cuadrosDeImagen(archivo: File, tiempos: number[], dibujar: Dibujar) {
  const puedeAnimar = 'ImageDecoder' in window && (await ImageDecoder.isTypeSupported(archivo.type))
  if (puedeAnimar && /gif|webp/.test(archivo.type)) {
    const decodificador = new ImageDecoder({ data: await archivo.arrayBuffer(), type: archivo.type })
    try {
      await Promise.all([decodificador.tracks.ready, decodificador.completed])
      const total = decodificador.tracks.selectedTrack?.frameCount ?? 1
      if (total > 1) {
        let indice = -1
        let hasta = 0
        for (const t of tiempos) {
          while (hasta <= t + 1e-6) {
            indice = (indice + 1) % total
            const cuadro = await decodificador.decode({ frameIndex: indice }).catch(() => null)
            if (!cuadro) {
              // Cuadro dañado: dejamos el anterior en vez de perder todo el sticker.
              hasta += 0.1
              continue
            }
            const { image } = cuadro
            hasta += Math.max(image.duration ?? 100_000, 20_000) / 1e6
            dibujar(image, image.displayWidth, image.displayHeight)
            image.close()
          }
          yield
        }
        return
      }
    } finally {
      decodificador.close()
    }
  }
  const imagen = await createImageBitmap(archivo)
  dibujar(imagen, imagen.width, imagen.height)
  imagen.close()
  for (let i = 0; i < tiempos.length; i++) yield
}

/** Arma el MP4 de 512×512 con sonido que WhatsApp convierte en sticker. Todo pasa en el navegador. */
export async function crearSticker(o: Opciones): Promise<Blob> {
  const mb = await cargar()
  if (!('VideoEncoder' in window) || !(await mb.canEncodeVideo('avc', { width: LADO, height: LADO, bitrate: 600_000 }))) {
    throw new ErrorSticker('Este navegador no puede crear el video. Abrí la página en Chrome, Edge o Safari actualizado.')
  }
  if (!(await mb.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: MUESTREO, bitrate: 96_000 }))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
    registerAacEncoder()
  }

  const sonidos: Sonido[] = []
  if (o.medio.tieneSonido && o.volumenVideo > 0) sonidos.push({ archivo: o.medio.archivo, inicio: o.inicioVideo, volumen: o.volumenVideo })
  if (o.musica && o.volumenMusica > 0) sonidos.push({ archivo: o.musica.archivo, inicio: 0, volumen: o.volumenMusica })
  const audio = await mezclar(sonidos, o.duracion)

  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = LADO
  const ctx = lienzo.getContext('2d', { alpha: false })!
  const dibujar: Dibujar = (fuente, ancho, alto) => {
    const elegir = o.encuadre === 'completo' ? Math.min : Math.max
    const escala = elegir(LADO / ancho, LADO / alto)
    ctx.fillStyle = o.fondo
    ctx.fillRect(0, 0, LADO, LADO)
    ctx.drawImage(fuente, (LADO - ancho * escala) / 2, (LADO - alto * escala) / 2, ancho * escala, alto * escala)
  }

  const destino = new mb.BufferTarget()
  const salida = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: destino })
  const pistaVideo = new mb.CanvasSource(lienzo, { codec: 'avc', bitrate: 600_000 })
  const pistaAudio = new mb.AudioBufferSource({ codec: 'aac', bitrate: 96_000 })
  salida.addVideoTrack(pistaVideo, { frameRate: FPS })
  salida.addAudioTrack(pistaAudio)

  try {
    await salida.start()
    const tiempos = Array.from({ length: Math.round(o.duracion * FPS) }, (_, i) => i / FPS)
    const cuadros = o.medio.tipo === 'video'
      ? cuadrosDeVideo(o.medio.archivo, o.inicioVideo, tiempos, dibujar)
      : cuadrosDeImagen(o.medio.archivo, tiempos, dibujar)
    const ponerVideo = async () => {
      let i = 0
      for await (const _ of cuadros) {
        await pistaVideo.add(i / FPS, 1 / FPS)
        o.alAvanzar(++i / tiempos.length)
      }
      pistaVideo.close()
    }
    const ponerAudio = async () => {
      await pistaAudio.add(audio)
      pistaAudio.close()
    }
    await Promise.all([ponerVideo(), ponerAudio()])
    await salida.finalize()
  } catch (error) {
    if (salida.state !== 'finalized') await salida.cancel().catch(() => {})
    throw error
  }
  return new Blob([destino.buffer!], { type: 'video/mp4' })
}
