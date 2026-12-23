
import React, { useState } from 'react'
import NavigationBar from '../../components/Navbar/Navbar'
import styles from "./Home.module.css"
import type { ActualFileObject } from 'filepond';
import ImageUploader from '../../components/ImagenUploader/imageUploader'

function Home() {
    const [imagen, setImagen] = useState<ActualFileObject[]>([]);
    const [sonido, setSonido] = useState<ActualFileObject[]>([]);

    function mostrar(){
      console.log("datos :",imagen," /",sonido)
    }
    const manejarSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    };
  return (<>
    <NavigationBar></NavigationBar>
      <form className={styles.contenedor} onSubmit={manejarSubmit}>
        <div className={styles.contenedor_texto}>
           <h3>agrega tu archivo acá</h3>
        </div>
        <div>
            <div className={styles.contenedor_interactuables}>
              <div className={styles.contenedor_subidos}>
                <ImageUploader imagen="gif/imagen" setFilesPadre={setImagen}></ImageUploader>
                <ImageUploader setFilesPadre={setSonido} imagen='sonido'></ImageUploader>
              </div>
            </div>
        </div>
        <button type="submit" className={styles.button_convert} onClick={mostrar}> Convertir</button>
      </form>
    </>
  )
}

export default Home