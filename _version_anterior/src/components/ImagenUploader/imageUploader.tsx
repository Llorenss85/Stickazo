import { FilePond } from 'react-filepond';
import type { ActualFileObject } from 'filepond';
import 'filepond/dist/filepond.min.css';
import { useState } from 'react';
import styles from "./imageUploader.module.css"

interface IamgeProps{
  imagen:string;
  setFilesPadre: (parametro :ActualFileObject[])=> void;
}


function ImageUploader({imagen, setFilesPadre}:IamgeProps) {
  const [files, setFiles] = useState<ActualFileObject[]>([]);

return (
  <div className={styles.contenedor}>
     <FilePond className={styles.contenedor_fondo}
    files={files}
    onupdatefiles={(fileItems) => {
      setFiles(fileItems.map(item => item.file));
      setFilesPadre(fileItems.map(item => item.file));
    }}
    allowMultiple={false}
    acceptedFileTypes={['image/png', 'image/jpeg', 'image/webp', 'image/gif']}
    labelIdle={`Arrastrá tu ${imagen} o <span class='filepond--label-action '>buscá un archivo</span>`}
  />
  </div>
);
}

export default ImageUploader;