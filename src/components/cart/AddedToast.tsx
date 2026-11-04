import { useEffect, useState } from 'react'
import { useUiStore } from '../../lib/ui-store'
import { CheckIcon } from '../ui/icons'

const TOAST_MS = 3000

// Aviso de DESIGN.md: píldora Tinta abajo (centro en celular, derecha desde md). El role="status" está siempre
// montado y solo cambia su contenido: así el lector de pantalla anuncia "Agregado al carrito" y qué se agregó.
export default function AddedToast() {
  const visible = useUiStore((s) => s.toastVisible)
  const detail = useUiStore((s) => s.toastDetail)
  const addedCount = useUiStore((s) => s.addedCount)
  const openCart = useUiStore((s) => s.openCart)
  const dismiss = useUiStore((s) => s.dismissToast)
  // Con el mouse encima o el foco adentro el aviso no se va: así un usuario de teclado o lector llega al botón.
  const [paused, setPaused] = useState(false)

  // addedCount reinicia los 3 segundos si se agrega otro producto con el aviso a la vista.
  useEffect(() => {
    if (!visible || paused) return
    const timer = setTimeout(dismiss, TOAST_MS)
    return () => clearTimeout(timer)
  }, [visible, paused, addedCount, dismiss])

  return (
    <div
      role="status"
      data-testid="toast"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 md:justify-end"
    >
      {visible && (
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="pointer-events-auto flex max-w-full items-center gap-3 rounded-pill bg-tinta py-1.5 pr-1.5 pl-4 text-small font-bold text-blanco"
        >
          <CheckIcon className="size-5 shrink-0 text-amarillo" />
          <span className="min-w-0">
            Agregado al carrito
            <span className="block truncate text-caption font-semibold text-borde">
              {detail}
            </span>
          </span>
          <button
            type="button"
            onClick={openCart}
            className="min-h-11 shrink-0 cursor-pointer rounded-pill px-3 font-extrabold text-amarillo underline underline-offset-4"
          >
            Ver carrito
          </button>
        </div>
      )}
    </div>
  )
}
