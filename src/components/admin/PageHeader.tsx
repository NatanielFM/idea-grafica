import { useEffect, type ReactNode } from 'react'

// Título de cada pantalla (h1) + acción principal a la derecha. También pone el título de la pestaña.
export default function PageHeader({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} · Panel`
  }, [title])
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-heading font-extrabold">{title}</h1>
      {children}
    </div>
  )
}
