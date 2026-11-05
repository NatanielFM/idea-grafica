import { cn } from '../../lib/cn'

// Bloque de carga de DESIGN.md: Amarillo Suave, radio de media, pulso suave de opacidad. Es decoración (aria-hidden):
// quien carga avisa con <LoadingStatus>.
export default function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulso rounded-media bg-amarillo-suave', className)}
    />
  )
}

/** Aviso para lectores de pantalla mientras se ven los esqueletos. */
export function LoadingStatus({ children }: { children: string }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  )
}
