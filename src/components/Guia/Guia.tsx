import { useEffect, useRef, useState } from 'react'
import Icono, { type NombreIcono } from '../Icono/Icono'
import styles from './Guia.module.css'

type Sistema = 'android' | 'iphone'
interface Paso { icono: NombreIcono; titulo: string; detalle: string; soloCompu?: boolean }

function pasos(sistema: Sistema): Paso[] {
  const iphone = sistema === 'iphone'
  const galeria = iphone ? 'Fotos' : 'la galería'
  const guardar: Paso = iphone
    ? { icono: 'bajar', titulo: 'Guardá el video en Fotos', detalle: 'Safari lo deja en la app Archivos, dentro de Descargas. Abrilo, tocá Compartir y elegí «Guardar video».' }
    : { icono: 'bajar', titulo: 'Fijate que el video esté en la galería', detalle: 'Suele aparecer en el álbum Descargas o Download.' }
  return [
    {
      icono: 'enlace', titulo: 'Pasalo a tu celular', soloCompu: true,
      detalle: 'WhatsApp Web no permite crear stickers con sonido. Mandate el video a tu propio chat y guardalo en el teléfono.',
    },
    guardar,
    { icono: 'sticker', titulo: 'Abrí un chat y tocá el ícono de stickers', detalle: 'Está al lado de donde escribís el mensaje.' },
    { icono: 'mas', titulo: 'Tocá «Crear» y elegí el video', detalle: `Buscalo en ${galeria}. WhatsApp lo convierte solo en un sticker animado.` },
    { icono: 'sonido', titulo: 'Tocá el botón de sonido, arriba', detalle: 'Es el de las ondas. En «Agregar sonido» elegí «Sonido original». Sin este paso puede quedar mudo.' },
    { icono: 'enviar', titulo: 'Envialo', detalle: 'Llega en silencio: quien lo recibe toca el parlante para escucharlo.' },
    { icono: 'mas', titulo: 'Guardalo para volver a usarlo', detalle: 'Tocá el sticker en el chat y agregalo a favoritos.' },
  ]
}

function Guia({ descargado, alCerrar }: { descargado: boolean; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [sistema, setSistema] = useState<Sistema>(() => (/iphone|ipad/i.test(navigator.userAgent) ? 'iphone' : 'android'))

  useEffect(() => {
    const d = dialogo.current
    d?.showModal()
    return () => d?.close()
  }, [])

  return (
    <dialog ref={dialogo} className={styles.guia} aria-labelledby="guia-titulo" onCancel={alCerrar}
      onClick={(e) => { if (e.target === e.currentTarget) alCerrar() }}>
      <div className={styles.caja}>
        <header>
          <h2 id="guia-titulo">{descargado ? 'Descargado. Ahora ponelo en WhatsApp' : 'Cómo ponerlo en WhatsApp'}</h2>
          <button className={styles.cerrar} onClick={alCerrar} aria-label="Cerrar"><Icono nombre="cerrar" /></button>
        </header>
        <div className={styles.sistemas} role="group" aria-label="Tu celular">
          <button aria-pressed={sistema === 'android'} onClick={() => setSistema('android')}>Android</button>
          <button aria-pressed={sistema === 'iphone'} onClick={() => setSistema('iphone')}>iPhone</button>
        </div>
        <ol className={styles.pasos}>
          {pasos(sistema).map((p) => (
            <li key={p.titulo} className={p.soloCompu ? styles.soloCompu : undefined}>
              <span className={styles.icono}><Icono nombre={p.icono} /></span>
              <div><h3>{p.titulo}</h3><p>{p.detalle}</p></div>
            </li>
          ))}
        </ol>
        <p className={styles.nota}>
          <strong>¿No te aparece el botón de sonido?</strong> WhatsApp lo está habilitando de a poco, cuenta por cuenta.
          Actualizá la app y probá en unos días. Mientras tanto, el video sirve igual como sticker animado sin sonido.
          Los nombres de los botones pueden cambiar un poco según tu versión.
        </p>
      </div>
    </dialog>
  )
}

export default Guia
