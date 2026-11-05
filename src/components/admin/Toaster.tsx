import { useEffect } from 'react'
import { useNotices } from '../../lib/admin-queries'
import { AlertIcon, CheckIcon, CloseIcon } from '../ui/icons'

const OK_MS = 4000

// Avisos de DESIGN.md: éxito = píldora Tinta con check Amarillo; error = Error Suave con borde de error.
// El contenedor role="status" está siempre montado y solo cambia su contenido, para que el lector de pantalla lo anuncie.
export default function Toaster() {
  const notice = useNotices((s) => s.notice)
  const dismiss = useNotices((s) => s.dismiss)

  // Los de éxito se van solos; los de error se quedan hasta que se cierran o llega otro aviso.
  useEffect(() => {
    if (notice?.kind !== 'ok') return
    const timer = setTimeout(dismiss, OK_MS)
    return () => clearTimeout(timer)
  }, [notice, dismiss])

  return (
    <div
      role="status"
      data-testid="admin-notice"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-40 flex justify-center px-4 md:bottom-6 md:justify-end"
    >
      {notice?.kind === 'ok' && (
        <p className="pointer-events-auto flex max-w-full items-center gap-3 rounded-pill bg-tinta py-3 pr-5 pl-4 text-small font-bold text-blanco">
          <CheckIcon className="size-5 shrink-0 text-amarillo" />
          {notice.text}
        </p>
      )}
      {notice?.kind === 'error' && (
        <div
          role="alert"
          className="pointer-events-auto flex max-w-lg items-start gap-3 rounded-card border-[1.5px] border-error bg-error-suave py-3 pr-2 pl-4 text-small font-bold text-error"
        >
          <AlertIcon className="mt-0.5 size-5 shrink-0" />
          <p className="min-w-0 flex-1 py-1">{notice.text}</p>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Cerrar aviso"
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pill"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
