import { useEffect, useRef, useState, type RefObject } from 'react'

const MENSAJE = '[data-mensaje]'

function suave(): ScrollBehavior {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

/**
 * Se comporta como un chat: cuando aparece un mensaje baja hasta él, y cuenta los que
 * quedaron abajo sin ver. Cualquier elemento con data-mensaje dentro del chat cuenta.
 */
export function useMensajesNuevos(chat: RefObject<HTMLElement | null>) {
  const [sinVer, setSinVer] = useState(0)
  const [abajo, setAbajo] = useState(true)
  const pendientes = useRef(new Set<Element>())

  useEffect(() => {
    const caja = chat.current
    if (!caja) return
    const espera = pendientes.current
    const conocidos = new WeakSet<Element>()

    const actualizar = () => {
      for (const m of espera) if (!m.isConnected) espera.delete(m)
      setSinVer(espera.size)
      setAbajo(caja.scrollHeight - caja.scrollTop - caja.clientHeight < 60)
    }

    // Cuenta como visto cuando asoma de verdad, no por unos pocos píxeles.
    const vista = new IntersectionObserver((entradas) => {
      for (const { isIntersecting, target } of entradas) {
        if (!isIntersecting) continue
        espera.delete(target)
        vista.unobserve(target)
      }
      actualizar()
    }, { root: caja, rootMargin: '0px 0px -40px 0px' })

    const registrar = () => {
      const nuevos = [...caja.querySelectorAll(MENSAJE)].filter((m) => !conocidos.has(m))
      for (const m of nuevos) {
        conocidos.add(m)
        espera.add(m)
        vista.observe(m)
      }
      actualizar()
      return nuevos.at(-1)
    }

    registrar()
    const cambios = new MutationObserver(() => registrar()?.scrollIntoView({ behavior: suave(), block: 'end' }))
    cambios.observe(caja, { childList: true, subtree: true })
    const tamano = new ResizeObserver(actualizar)
    tamano.observe(caja)
    caja.addEventListener('scroll', actualizar, { passive: true })
    return () => {
      cambios.disconnect()
      vista.disconnect()
      tamano.disconnect()
      caja.removeEventListener('scroll', actualizar)
      espera.clear()
    }
  }, [chat])

  /** Va al primer mensaje sin ver o, si no hay, al final del chat. */
  function bajar() {
    const [primero] = pendientes.current
    if (primero) primero.scrollIntoView({ behavior: suave(), block: 'end' })
    else chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: suave() })
  }

  return { sinVer, abajo, bajar }
}
