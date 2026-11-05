import type { ReactNode } from 'react'
import Button from '../ui/Button'
import Modal from './Modal'

type ConfirmDialogProps = {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel?: string
  /** Acción destructiva: botón de contorno con texto y borde de error (DESIGN.md). */
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

// Siempre que se borra algo: dice qué va a pasar y deja el foco en "Cancelar" (el primer botón).
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancelar',
  destructive,
  busy,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="mt-3 text-grafito">{children}</div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="contorno" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button
          variant={destructive ? 'contorno' : 'tinta'}
          className={destructive ? 'border-error text-error' : undefined}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Un momento…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
