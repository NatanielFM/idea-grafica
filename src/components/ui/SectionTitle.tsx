import type { ReactNode } from 'react'
import { RaysDoodle } from './icons'

type SectionTitleProps = {
  children: ReactNode
  /** Anotación manuscrita al costado ("los más pedidos ♡"). */
  note?: string
  id?: string
}

// Título de sección de DESIGN.md: Kaushan + nota Caveat + rayitos. Alineado a la izquierda.
export default function SectionTitle({
  children,
  note,
  id,
}: SectionTitleProps) {
  return (
    <div className="reveal flex flex-wrap items-end gap-x-4 gap-y-1">
      <h2 id={id} className="relative font-display text-display-sm">
        {children}
        <RaysDoodle className="absolute -top-3 -right-8 size-7 rotate-12 text-tinta" />
      </h2>
      {note && (
        <p className="-rotate-2 pb-1 font-mano text-nota font-bold text-grafito">
          {note}
        </p>
      )}
    </div>
  )
}
