import { useDropzone, type Accept } from 'react-dropzone'
import Icono, { type NombreIcono } from '../Icono/Icono'
import styles from './imageUploader.module.css'

interface Props {
  titulo: string
  ayuda: string
  icono: NombreIcono
  acepta: Accept
  /** Versión chica, para cambiar un archivo ya elegido */
  compacto?: boolean
  cargando?: boolean
  alElegir: (archivo: File) => void
  alRechazar: () => void
}

function ImageUploader({ titulo, ayuda, icono, acepta, compacto, cargando, alElegir, alRechazar }: Props) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: acepta,
    multiple: false,
    disabled: cargando,
    onDropAccepted: ([archivo]) => alElegir(archivo),
    onDropRejected: alRechazar,
  })
  return (
    <div {...getRootProps({
      role: 'button',
      'aria-label': titulo,
      'aria-busy': cargando,
      className: `${styles.zona} ${compacto ? styles.compacto : ''} ${isDragActive ? styles.activa : ''}`,
    })}>
      <input {...getInputProps()} />
      <span className={styles.icono}><Icono nombre={icono} tam={compacto ? 18 : 26} /></span>
      <span>
        <strong>{cargando ? 'Abriendo…' : isDragActive ? 'Soltalo acá' : titulo}</strong>
        {!compacto && <small>{ayuda}</small>}
      </span>
    </div>
  )
}

export default ImageUploader
