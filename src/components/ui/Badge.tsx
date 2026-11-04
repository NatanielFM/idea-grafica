import { useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

type BadgeProps = {
  /** 'contador' = círculo del carrito; 'destacado' = etiqueta torcida sobre la imagen ("Destacado", "Nuevo"). */
  variant?: 'contador' | 'destacado'
  children: ReactNode
  /** Solo para 'contador': lo que lee el lector de pantalla, por ejemplo "2 productos en el carrito". */
  label?: string
  /** Solo para 'contador': si cambia, repite el rebote aunque el número sea el mismo. */
  pulse?: number
  className?: string
}

const base =
  'inline-flex items-center justify-center border-[1.5px] border-tinta text-caption leading-none font-extrabold text-tinta'

export default function Badge({
  variant = 'destacado',
  children,
  label,
  pulse,
  className,
}: BadgeProps) {
  // Cuenta cuántas veces cambió el valor: cambiar el key re-monta el span y reinicia el rebote.
  // Es el patrón de React para "ajustar estado cuando cambia una prop" (sin useEffect).
  const [prev, setPrev] = useState({ children, pulse })
  const [bumps, setBumps] = useState(0)
  if (prev.children !== children || prev.pulse !== pulse) {
    setPrev({ children, pulse })
    setBumps(bumps + 1)
  }

  if (variant === 'contador') {
    return (
      <span
        key={bumps}
        className={cn(
          base,
          'size-[22px] rounded-pill bg-amarillo tabular-nums',
          bumps > 0 && 'animate-rebote',
          className,
        )}
      >
        <span aria-hidden={label ? true : undefined}>{children}</span>
        {label && <span className="sr-only">{label}</span>}
      </span>
    )
  }
  return (
    <span
      className={cn(
        base,
        'h-6 -rotate-4 rounded-pill bg-postit px-2.5 py-0.5',
        className,
      )}
    >
      {children}
    </span>
  )
}
