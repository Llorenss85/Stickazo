import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Guia from '../../components/Guia/Guia'
import Icono from '../../components/Icono/Icono'
import Sticker from '../../components/Sticker/Sticker'
import { descargar, traerSticker } from '../../lib/compartir'
import { ErrorSticker } from '../../lib/sticker'
import styles from './Compartido.module.css'

/** Lo que ve quien abre un enlace /s/:id */
function Compartido() {
  const { id = '' } = useParams()
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [guia, setGuia] = useState(false)

  useEffect(() => {
    let vigente = true
    let creada = ''
    traerSticker(id).then((blob) => {
      if (!vigente) return
      creada = URL.createObjectURL(blob)
      setUrl(creada)
    }).catch((e) => {
      if (vigente) setError(e instanceof ErrorSticker ? e.message : 'No pude cargar el sticker. Revisá tu conexión.')
    })
    return () => {
      vigente = false
      if (creada) URL.revokeObjectURL(creada)
    }
  }, [id])

  return (
    <main className={styles.pagina}>
      <div className={styles.tarjeta}>
        <h1><img src="/favicon.svg" alt="" width="32" height="32" />StikSound</h1>
        {error ? <p role="alert">{error}</p> : !url ? <p role="status">Cargando el sticker…</p> : <>
          <p>Te mandaron un sticker con sonido. Tocalo para escucharlo.</p>
          <Sticker url={url} />
          <button className="boton principal" onClick={() => { descargar(url, 'sticker-stiksound.mp4'); setGuia(true) }}><Icono nombre="bajar" tam={20} />Descargar</button>
        </>}
        <Link className="boton" to="/">Crear el mío</Link>
      </div>
      {guia && <Guia descargado alCerrar={() => setGuia(false)} />}
    </main>
  )
}

export default Compartido
