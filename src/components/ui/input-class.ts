import { cn } from '../../lib/cn'

/** Estilo de inputs y textareas de DESIGN.md: 16px (evita el zoom en iPhone), contorno Tinta, 14px de radio. */
export const inputClass = cn(
  'block min-h-11 w-full rounded-input border-[1.5px] border-tinta bg-blanco px-3.5 py-2.5 text-body text-tinta placeholder:text-lapiz',
  'aria-invalid:border-error',
)
