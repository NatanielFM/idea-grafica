import type { ReactNode } from 'react'
import { BombitaIcon, HeartDoodle } from '../ui/icons'

// Estado vacío de DESIGN.md: garabato grande + nota manuscrita + botones.
export default function EmptyState({
  message,
  children,
}: {
  message: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <div className="relative">
        <BombitaIcon className="size-24 text-tinta" />
        <HeartDoodle className="absolute -right-6 bottom-2 size-7 rotate-12 stroke-tinta text-amarillo" />
      </div>
      <p className="mt-6 max-w-md font-mano text-[28px]/[1.2] font-bold">
        {message}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">{children}</div>
    </div>
  )
}
