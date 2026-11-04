import type { ReactNode } from 'react'
import { AlertIcon } from './icons'

type FieldProps = {
  /** Mismo id que el control: une la etiqueta y el mensaje de error. */
  id: string
  label: string
  /** "(opcional)" al lado de la etiqueta. */
  optional?: boolean
  /** Ayuda debajo del control, en Lápiz 13px. */
  help?: string
  error?: string
  children: ReactNode
}

// El control (input o textarea) va de children y apunta al error con aria-describedby={`${id}-error`}.
export default function Field({
  id,
  label,
  optional,
  help,
  error,
  children,
}: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-small font-bold">
        {label}
        {optional && (
          <span className="font-normal text-lapiz"> (opcional)</span>
        )}
      </label>
      {children}
      {help && <p className="mt-1 text-[13px] text-lapiz">{help}</p>}
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 flex items-start gap-1.5 text-small font-bold text-error"
        >
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}
