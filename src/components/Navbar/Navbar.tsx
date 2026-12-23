import Icono from '../Icono/Icono'
import styles from './navbar.module.css'

export interface Creado {
  id: number
  nombre: string
  url: string
  blob: Blob
  duracion: number
  hora: string
}

interface Props {
  creados: Creado[]
  /** Solo cuenta en celular: en compu el panel está siempre a la vista */
  abierta: boolean
  /** Presente cuando hay un sticker a medio armar */
  alVolver?: () => void
  alNuevo: () => void
  alGuia: () => void
  alElegir: (id: number) => void
}

function NavigationBar({ creados, abierta, alVolver, alNuevo, alGuia, alElegir }: Props) {
  return (
    <aside className={`${styles.lateral} ${abierta ? styles.abierta : ''}`}>
      <h1 className={styles.marca}><img src="/favicon.svg" alt="" width="32" height="32" />StikSound</h1>
      <nav aria-label="Principal">
        {alVolver && <button className={`${styles.fila} ${styles.soloCelular}`} onClick={alVolver}>
          <span className={styles.avatar}><Icono nombre="sticker" /></span>
          <span><strong>Seguir con mi sticker</strong><small>Volvé al chat donde lo estabas armando</small></span>
        </button>}
        <button className={styles.fila} onClick={alNuevo}>
          <span className={styles.avatar}><Icono nombre="mas" /></span>
          <span><strong>Nuevo sticker</strong><small>Imagen o video, más tu música</small></span>
        </button>
        <button className={styles.fila} onClick={alGuia}>
          <span className={styles.avatar}><Icono nombre="ayuda" /></span>
          <span><strong>Cómo ponerlo en WhatsApp</strong><small>Paso a paso para Android y iPhone</small></span>
        </button>
      </nav>
      <h2 className={styles.titulo}>Tus stickers</h2>
      {creados.length === 0
        ? <p className={styles.vacio}>Los que crees van a aparecer acá hasta que cierres la página.</p>
        : <ul className={styles.lista}>
          {creados.toReversed().map((c) => (
            <li key={c.id}>
              <button className={styles.fila} onClick={() => alElegir(c.id)}>
                <video className={styles.mini} src={c.url} muted playsInline preload="metadata" />
                <span><strong>{c.nombre}</strong><small>{c.duracion} s con sonido</small></span>
                <time>{c.hora}</time>
              </button>
            </li>
          ))}
        </ul>}
      <p className={styles.pie}>StikSound es independiente: no está afiliado a WhatsApp ni a Meta.</p>
    </aside>
  )
}

export default NavigationBar
