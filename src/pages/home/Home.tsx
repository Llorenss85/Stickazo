import { useEffect, useRef, useState } from 'react'
import NavigationBar, { type Creado } from '../../components/Navbar/Navbar'
import ImageUploader from '../../components/ImagenUploader/imageUploader'
import Barra from '../../components/Barra/Barra'
import Guia from '../../components/Guia/Guia'
import Icono from '../../components/Icono/Icono'
import Sticker from '../../components/Sticker/Sticker'
import { crearEnlace, descargar, esLocal, hayEnlaces, mandarPorWhatsApp } from '../../lib/compartir'
import { crearSticker, ErrorSticker, leerMedio, leerMusica, MAX_SEGUNDOS, type Encuadre, type Medio, type Musica } from '../../lib/sticker'
import { useMensajesNuevos } from '../../lib/useMensajesNuevos'
import styles from './Home.module.css'

const ACEPTA_MEDIO = {
  'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif', '.avif', '.bmp', '.svg', '.jfif'],
  'video/*': ['.mp4', '.mov', '.webm', '.mkv', '.m4v'],
}
const ACEPTA_MUSICA = { 'audio/*': ['.mp3', '.m4a', '.wav', '.ogg', '.opus', '.aac', '.flac'] }
const FONDOS = [['#ffffff', 'Blanco'], ['#111b21', 'Negro'], ['#25d366', 'Verde'], ['#c8a2e8', 'Lila'], ['#ffd54a', 'Amarillo']]

const reloj = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
const mensajeDe = (e: unknown, otro: string) => (e instanceof ErrorSticker ? e.message : otro)

function Home() {
  const [medio, setMedio] = useState<Medio | null>(null)
  const [musica, setMusica] = useState<Musica | null>(null)
  const [volumenVideo, setVolumenVideo] = useState(100)
  const [volumenMusica, setVolumenMusica] = useState(100)
  const [enLista, setEnLista] = useState(false)
  const [abriendo, setAbriendo] = useState<'medio' | 'musica' | null>(null)
  const [inicioVideo, setInicioVideo] = useState(0)
  const [segundos, setSegundos] = useState(MAX_SEGUNDOS)
  const [encuadre, setEncuadre] = useState<Encuadre>('completo')
  const [fondo, setFondo] = useState(FONDOS[0][0])
  const [avance, setAvance] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [creados, setCreados] = useState<Creado[]>([])
  const [guia, setGuia] = useState<'no' | 'ayuda' | 'descargado'>('no')
  const [enlaces, setEnlaces] = useState(false)
  const [escuchando, setEscuchando] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const chat = useRef<HTMLDivElement>(null)
  const { sinVer, abajo, bajar } = useMensajesNuevos(chat)
  const fin = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => { void hayEnlaces().then(setEnlaces) }, [])

  useEffect(() => {
    if (video.current) {
      video.current.volume = volumenVideo / 100
      video.current.muted = volumenVideo === 0
    }
    if (audio.current) audio.current.volume = volumenMusica / 100
  }, [medio, musica, volumenVideo, volumenMusica])

  const hayVideo = !!medio?.tieneSonido && volumenVideo > 0
  const hayMusica = !!musica && volumenMusica > 0
  // La duración nunca supera lo que dan el video ni el sonido elegidos.
  const tope = Math.min(
    MAX_SEGUNDOS,
    medio?.tipo === 'video' ? medio.duracion : MAX_SEGUNDOS,
    musica ? musica.duracion : MAX_SEGUNDOS,
  )
  // La duración se elige solo con música propia; sin música va el máximo posible.
  const duracion = Math.max(0.1, Math.floor(Math.min(musica ? segundos : MAX_SEGUNDOS, tope) * 10) / 10)
  const maxVideo = Math.max(0, (medio?.duracion ?? 0) - duracion)
  const desdeVideo = Math.min(inicioVideo, maxVideo)
  const ocupado = avance !== null
  const listo = !!medio && (hayVideo || hayMusica) && !abriendo

  async function elegirMedio(archivo: File) {
    setError('')
    parar()
    setAbriendo('medio')
    try {
      const nuevo = await leerMedio(archivo)
      if (medio) URL.revokeObjectURL(medio.url)
      setMedio(nuevo)
      setInicioVideo(0)
      setVolumenVideo(100)
    } catch (e) {
      setError(mensajeDe(e, 'No pude abrir ese archivo.'))
    }
    setAbriendo(null)
  }

  async function elegirMusica(archivo: File) {
    setError('')
    parar()
    setAbriendo('musica')
    try {
      const nueva = await leerMusica(archivo)
      if (musica) URL.revokeObjectURL(musica.url)
      setMusica(nueva)
      setVolumenMusica(100)
    } catch (e) {
      setError(mensajeDe(e, 'No pude abrir ese audio.'))
    }
    setAbriendo(null)
  }

  function parar() {
    clearTimeout(fin.current)
    audio.current?.pause()
    video.current?.pause()
    setEscuchando(false)
  }

  /** Reproduce el tramo elegido con los dos sonidos a la vez, como va a quedar. */
  function escuchar() {
    if (escuchando) return parar()
    const v = video.current
    const a = audio.current
    if (v) {
      v.currentTime = desdeVideo
      void v.play()
    }
    if (a && hayMusica) {
      a.currentTime = 0
      void a.play()
    }
    setEscuchando(true)
    fin.current = setTimeout(parar, duracion * 1000)
  }

  function quitarMusica() {
    parar()
    if (musica) URL.revokeObjectURL(musica.url)
    setMusica(null)
  }

  async function crear() {
    if (!medio || !listo) return
    setError('')
    setAvance(0)
    parar()
    try {
      const blob = await crearSticker({
        medio, musica, volumenVideo: volumenVideo / 100, volumenMusica: volumenMusica / 100, inicioVideo: desdeVideo,
        duracion, encuadre, fondo, alAvanzar: setAvance,
      })
      const id = creados.length + 1
      const nombre = medio.archivo.name.replace(/\.[^.]+$/, '') || 'sticker'
      const hora = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
      setCreados((previos) => [...previos, { id, nombre, blob, url: URL.createObjectURL(blob), duracion, hora }])
    } catch (e) {
      console.error(e)
      setError(mensajeDe(e, 'Algo falló al crear el sticker. Tus archivos siguen acá: tocá «Crear sticker» de nuevo.'))
    }
    setAvance(null)
  }

  function irA(id: number) {
    setEnLista(false)
    document.getElementById(`sticker-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function nuevo() {
    setEnLista(false)
    if (ocupado) return
    parar()
    if (medio) URL.revokeObjectURL(medio.url)
    if (musica) URL.revokeObjectURL(musica.url)
    setMedio(null)
    setMusica(null)
    setError('')
    chat.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const estado = ocupado ? `Creando… ${Math.round(avance * 100)} %`
    : !medio ? 'Falta la imagen o el video'
      : abriendo ? 'Abriendo…'
        : !listo ? (musica ? 'Está todo sin volumen' : 'Falta la música')
          : `Listo: ${duracion} s con ${hayVideo && hayMusica ? 'el video y tu música' : hayVideo ? 'el sonido del video' : 'tu música'}`

  return (
    <div className={`${styles.app} ${enLista ? styles.enLista : ''}`}>
      <NavigationBar abierta={enLista} alVolver={medio ? () => setEnLista(false) : undefined} creados={creados} alNuevo={nuevo} alGuia={() => setGuia('ayuda')} alElegir={irA} />
      <main className={styles.principal}>
        <header className={styles.cabecera}>
          <button className={styles.volver} onClick={() => setEnLista(true)} aria-label="Ver el menú y tus stickers"><Icono nombre="volver" /></button>
          <img src="/favicon.svg" alt="" width="40" height="40" />
          <div><strong>StikSound</strong><small>{ocupado ? 'creando tu sticker…' : 'stickers con sonido'}</small></div>
          <button className={styles.ayuda} onClick={() => setGuia('ayuda')} aria-label="Cómo ponerlo en WhatsApp"><Icono nombre="ayuda" /></button>
        </header>

        <div className={styles.chat} ref={chat}>
          <fieldset className={styles.mensajes} disabled={ocupado}>
            <legend className="oculto">Crear un sticker</legend>

            <section data-mensaje className={styles.entra}>
              <p>¡Hola! Mandame una <b>imagen</b>, un <b>GIF</b> o un <b>video</b> y lo hacemos sticker con sonido.</p>
              {!medio && <ImageUploader titulo="Elegí una imagen o un video" ayuda="También podés arrastrarlo hasta acá" icono="imagen"
                acepta={ACEPTA_MEDIO} cargando={abriendo === 'medio' || ocupado} alElegir={elegirMedio} />}
            </section>

            {medio && <section data-mensaje className={styles.sale}>
              <div className={styles.vista} style={{ background: fondo }}>
                {medio.tipo === 'video'
                  ? <video ref={video} src={medio.url} muted playsInline preload="auto" style={{ objectFit: encuadre === 'completo' ? 'contain' : 'cover' }} />
                  : <img src={medio.url} alt="Tu imagen" style={{ objectFit: encuadre === 'completo' ? 'contain' : 'cover' }} />}
                {listo && <button className={styles.play} onClick={escuchar} aria-label={escuchando ? 'Pausar' : 'Escuchar cómo queda'}>
                  <Icono nombre={escuchando ? 'pausa' : 'play'} />
                </button>}
              </div>
              {medio.tipo === 'video' && maxVideo > 0 && <Barra icono="video" titulo="El video empieza en" valor={reloj(desdeVideo)}
                max={maxVideo} paso={0.1} actual={desdeVideo} alCambiar={(v) => {
                  parar()
                  setInicioVideo(v)
                  if (video.current) video.current.currentTime = v
                }} />}
              <div className={styles.opciones} role="group" aria-label="Encuadre">
                <button aria-pressed={encuadre === 'completo'} onClick={() => setEncuadre('completo')}>Entero</button>
                <button aria-pressed={encuadre === 'recortar'} onClick={() => setEncuadre('recortar')}>Llenar cuadrado</button>
              </div>
              <div className={styles.fondos} role="group" aria-label="Color de fondo">
                <span>Fondo</span>
                {FONDOS.map(([color, nombre]) => <button key={color} style={{ background: color }} aria-label={nombre} title={nombre}
                  aria-pressed={fondo === color} onClick={() => setFondo(color)} />)}
              </div>
              <ImageUploader compacto titulo="Cambiar" ayuda="" icono="imagen" acepta={ACEPTA_MEDIO} cargando={abriendo === 'medio' || ocupado}
                alElegir={elegirMedio} />
            </section>}

            {medio && <section data-mensaje className={styles.entra}>
              {medio.tieneSonido ? <>
                <p>Tu video ya tiene sonido. Podés bajarlo o sacarlo, y sumarle música.</p>
                <Barra icono="video" titulo="Volumen del video" valor={volumenVideo ? `${volumenVideo} %` : 'Sin sonido'}
                  max={100} paso={5} actual={volumenVideo} alCambiar={setVolumenVideo}>
                  <button className={styles.silenciar} onClick={() => setVolumenVideo(volumenVideo ? 0 : 100)}
                    aria-label={volumenVideo ? 'Sacar el sonido del video' : 'Devolver el sonido del video'}>
                    <Icono nombre={volumenVideo ? 'parlante' : 'mudo'} />
                  </button>
                </Barra>
              </> : <p>Buenísimo. Ahora mandame la música o el sonido.</p>}
              {!musica && <ImageUploader titulo={medio.tieneSonido ? 'Agregá tu música' : 'Elegí tu música'}
                ayuda={hayVideo ? 'Es opcional: MP3, M4A, WAV, OGG' : 'MP3, M4A, WAV, OGG o una nota de voz'} icono="musica"
                acepta={ACEPTA_MUSICA} cargando={abriendo === 'musica' || ocupado} alElegir={elegirMusica} />}
            </section>}

            {medio && musica && <section data-mensaje className={styles.sale}>
              <div className={styles.pista}>
                <button className={styles.play} onClick={escuchar} disabled={!listo} aria-label={escuchando ? 'Pausar' : 'Escuchar cómo queda'}>
                  <Icono nombre={escuchando ? 'pausa' : 'play'} />
                </button>
                <span><strong>{musica.archivo.name}</strong><small>Dura {reloj(musica.duracion)}</small></span>
              </div>
              <audio ref={audio} src={musica.url} preload="auto" />
              <Barra icono="musica" de="musica" titulo="Volumen de la música" valor={volumenMusica ? `${volumenMusica} %` : 'Sin sonido'}
                max={100} paso={5} actual={volumenMusica} alCambiar={setVolumenMusica} />
              <div className={styles.opciones}>
                <ImageUploader compacto titulo="Cambiar" ayuda="" icono="musica" acepta={ACEPTA_MUSICA} cargando={abriendo === 'musica' || ocupado}
                  alElegir={elegirMusica} />
                <button onClick={quitarMusica}>Quitar</button>
              </div>
            </section>}

            {medio && musica && tope > 1 && <section data-mensaje className={styles.entra}>
              <Barra icono="reloj" titulo="¿Cuánto dura?" valor={`${duracion} s`} min={1} max={Math.floor(tope * 10) / 10} paso={0.1}
                actual={duracion} alCambiar={(v) => { parar(); setSegundos(v) }} />
              <small className={styles.tenue}>Hasta 5 segundos, para que WhatsApp no te lo corte.</small>
            </section>}
          </fieldset>

          {creados.map((c) => <Resultado key={c.id} creado={c} enlaces={enlaces} alDescargar={() => setGuia('descargado')} alNuevo={nuevo} />)}
        </div>

        <footer className={styles.barra}>
          {(sinVer > 0 || !abajo) && <button className={`${styles.flecha} ${sinVer ? styles.conNuevos : ''}`} onClick={bajar}
            aria-label={sinVer ? `Ver ${sinVer} ${sinVer === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}` : 'Ir al final del chat'}>
            {sinVer > 0 && <><b>{sinVer}</b><span>{sinVer === 1 ? 'Mensaje nuevo' : 'Mensajes nuevos'}</span></>}
            <Icono nombre="flechaAbajo" />
          </button>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.redactar}>
            <p className={styles.estado} role="status">
              {ocupado && <span className={styles.progreso} style={{ transform: `scaleX(${avance})` }} />}
              <span>{estado}</span>
            </p>
            <button className="boton principal" onClick={crear} disabled={!listo || ocupado}><Icono nombre="enviar" tam={20} />Crear sticker</button>
          </div>
        </footer>
      </main>
      {guia !== 'no' && <Guia descargado={guia === 'descargado'} alCerrar={() => setGuia('no')} />}
    </div>
  )
}

interface ResultadoProps { creado: Creado; enlaces: boolean; alDescargar: () => void; alNuevo: () => void }

function Resultado({ creado, enlaces, alDescargar, alNuevo }: ResultadoProps) {
  const [enlace, setEnlace] = useState('')
  const [aviso, setAviso] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const archivo = new File([creado.blob], `${creado.nombre}-stiksound.mp4`, { type: 'video/mp4' })

  async function copiar(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setAviso('Enlace copiado.')
    } catch {
      setAviso('Copialo desde el cuadro de arriba.')
    }
  }

  async function mandar() {
    const como = await mandarPorWhatsApp(archivo, creado.url)
    if (como === 'adjuntar') setAviso('Te descargué el video y abrí WhatsApp con el mensaje escrito. Elegí el chat y arrastrá el video ahí.')
  }

  async function generar() {
    setSubiendo(true)
    setAviso('')
    try {
      const url = await crearEnlace(creado.blob)
      setEnlace(url)
      await copiar(url)
    } catch (e) {
      setAviso(mensajeDe(e, 'No pude crear el enlace.'))
    }
    setSubiendo(false)
  }

  return (
    <div className={styles.resultado} id={`sticker-${creado.id}`}>
      <div data-mensaje><Sticker url={creado.url} /></div>
      <time className={styles.hora}>{creado.hora}</time>
      <section data-mensaje className={styles.entra}>
        <p>¡Quedó! Tocalo para escucharlo. Pesa {Math.max(1, Math.round(creado.blob.size / 1024))} KB.</p>
        <div className={styles.acciones}>
          <button className="boton principal" onClick={() => void mandar()}><Icono nombre="enviar" tam={20} />Mandar por WhatsApp</button>
          <button className="boton" onClick={() => { descargar(creado.url, archivo.name); alDescargar() }}><Icono nombre="bajar" tam={20} />Descargar</button>
          {enlaces && !enlace && <button className="boton" onClick={generar} disabled={subiendo}><Icono nombre="enlace" tam={20} />{subiendo ? 'Creando enlace…' : 'Crear enlace'}</button>}
          <button className="boton" onClick={alNuevo}><Icono nombre="mas" tam={20} />Hacer otro</button>
        </div>
        {enlaces && !enlace && <small className={styles.tenue}>El enlace sube el sticker al servidor por 7 días. Lo ve cualquiera que lo tenga.</small>}
      </section>
      {enlace && <section data-mensaje className={styles.entra}>
        <p>Este es el enlace de tu sticker:</p>
        <div className={styles.enlace}>
          <input readOnly value={enlace} aria-label="Enlace del sticker" onFocus={(e) => e.target.select()} />
          <button className="boton" onClick={() => void copiar(enlace)}>Copiar</button>
          <a className="boton" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Mirá este sticker con sonido: ${enlace}`)}`}>Mandar enlace</a>
        </div>
        {esLocal() && <small className={styles.tenue}>Ojo: como la página corre en tu computadora, este enlace solo abre acá. Va a andar para todos cuando la publiques.</small>}
      </section>}
      {aviso && <section data-mensaje key={aviso} className={styles.entra} role="status"><p>{aviso}</p></section>}
    </div>
  )
}

export default Home
