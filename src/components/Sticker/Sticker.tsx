import { useRef, useState } from 'react'
import Icono from '../Icono/Icono'
import styles from './Sticker.module.css'

/** El sticker como se ve en el chat: en silencio hasta que lo tocás. */
function Sticker({ url }: { url: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [suena, setSuena] = useState(false)

  function alternar() {
    const v = video.current
    if (!v) return
    v.muted = suena
    if (!suena) v.currentTime = 0
    void v.play()
    setSuena(!suena)
  }

  return (
    <button className={styles.sticker} onClick={alternar} aria-pressed={suena} aria-label={suena ? 'Silenciar el sticker' : 'Escuchar el sticker'}>
      <video ref={video} src={url} autoPlay loop muted playsInline />
      <span className={styles.sonido}><Icono nombre={suena ? 'parlante' : 'mudo'} tam={18} /></span>
    </button>
  )
}

export default Sticker
