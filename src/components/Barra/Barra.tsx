import type { ReactNode } from 'react'
import Icono, { type NombreIcono } from '../Icono/Icono'
import styles from './Barra.module.css'

interface Props {
  icono: NombreIcono
  /** El video va en verde y la música en violeta, para no confundir las barras */
  de?: 'video' | 'musica'
  titulo: string
  valor: string
  min?: number
  max: number
  paso: number
  actual: number
  alCambiar: (valor: number) => void
  children?: ReactNode
}

function Barra({ icono, de = 'video', titulo, valor, min = 0, max, paso, actual, alCambiar, children }: Props) {
  return (
    <div className={`${styles.barra} ${styles[de]}`}>
      <span className={styles.icono}><Icono nombre={icono} tam={20} /></span>
      <label>
        <span>{titulo} <output>{valor}</output></span>
        <input type="range" min={min} max={max} step={paso} value={actual} aria-valuetext={valor} onChange={(e) => alCambiar(+e.target.value)} />
      </label>
      {children}
    </div>
  )
}

export default Barra
