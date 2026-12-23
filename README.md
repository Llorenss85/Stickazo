# StikSound

Página para crear stickers con sonido para WhatsApp: subís una imagen, GIF o video, le ponés música
(o dejás el sonido del video) y descargás un MP4 de 512×512 que WhatsApp convierte en sticker.

## Usarla

```
npm install
npm run dev
```

## Publicarla

```
npm run build
npm start
```

`npm start` entrega la página y guarda los stickers compartidos por enlace. Necesita Node 22.18 o más nuevo y un
hosting que corra Node con disco persistente. En un hosting estático (Netlify, GitHub Pages) la página funciona
igual, pero sin el botón de crear enlace. Tiene que estar en HTTPS: sin eso el navegador no deja crear videos.

| Variable | Para qué | Por defecto |
| --- | --- | --- |
| `PORT` | Puerto | `3000` |
| `STICKERS_DIR` | Dónde se guardan los stickers compartidos | `data/stickers` |
| `TRUST_PROXY` | Poner `1` si el hosting usa un proxy adelante, para limitar por visitante | vacío |

Los enlaces vencen a los 7 días. Límites: 3 MB por sticker, 30 enlaces por hora por visitante y 500 MB en total.

## Cómo está armada

- `src/lib/sticker.ts`: convierte todo en el navegador, sin subir nada.
- `src/lib/compartir.ts`: descarga y enlaces.
- `server/stickers.ts`: API de enlaces, la misma en desarrollo y en producción.
