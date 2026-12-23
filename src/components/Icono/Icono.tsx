const TRAZOS = {
  sticker: 'M20 12V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5l8-8Zm0 0h-5a3 3 0 0 0-3 3v5',
  musica: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  imagen: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm-1 12 5-5 4 4 2-2 5 5M15.5 9h.01',
  bajar: 'M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14',
  enlace: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  ayuda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.500-11.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 16.500h.01',
  cerrar: 'M6 6l12 12M18 6 6 18',
  enviar: 'M4 12 3 4l18 8-18 8 1-8Zm0 0h8',
  mas: 'M12 5v14M5 12h14',
  sonido: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4',
  mudo: 'M4 10v4h3l5 4V6l-5 4H4Zm12 0 4 4m0-4-4 4',
  parlante: 'M4 10v4h3l5 4V6l-5 4H4Zm12-1a4 4 0 0 1 0 6m2.500-8.500a8 8 0 0 1 0 11',
  video: 'M4 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm11 5 6-3.500v9L15 13',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2',
  volver: 'M20 12H4m0 0 6-6m-6 6 6 6',
  flechaAbajo: 'M6 9.500l6 6 6-6',
  play: 'M7 5v14l12-7L7 5Z',
  pausa: 'M8 5v14M16 5v14',
}
export type NombreIcono = keyof typeof TRAZOS

function Icono({ nombre, tam = 22 }: { nombre: NombreIcono; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}
export default Icono
