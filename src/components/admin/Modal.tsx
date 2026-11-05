import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { CloseIcon } from '../ui/icons'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  /** 'center' = diálogo de confirmación; 'side' = panel que entra desde la derecha. */
  variant?: 'center' | 'side'
  children: ReactNode
}

// Mismo criterio que el carrito: <dialog> con showModal() atrapa el foco, cierra con Escape y deja inerte el resto.
// Los hijos solo existen mientras está abierto: al cerrar, los formularios de adentro se reinician solos.
export default function Modal({
  open,
  onClose,
  title,
  variant = 'center',
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      // Escape: se avisa al padre para que cierre (el estado manda, no el navegador).
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // Tocar el fondo oscuro (el click cae sobre el <dialog> mismo, no sobre su contenido).
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        'bg-papel text-tinta backdrop:bg-tinta/40',
        variant === 'center'
          ? 'm-auto w-[min(28rem,calc(100%-2rem))] rounded-card border-[1.5px] border-tinta p-5'
          : 'm-0 ml-auto h-dvh max-h-none w-full max-w-md border-l-[1.5px] border-tinta p-0',
      )}
    >
      {open && (
        <div className={variant === 'side' ? 'flex h-full flex-col' : ''}>
          <div
            className={cn(
              'flex items-center justify-between gap-3',
              variant === 'side' && 'border-b border-borde px-5 py-3',
            )}
          >
            <h2 className="text-subheading font-extrabold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill border-[1.5px] border-tinta bg-blanco"
            >
              <CloseIcon className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
