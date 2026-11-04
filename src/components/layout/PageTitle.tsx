import { use } from 'react'
import { cached } from '../../lib/cached'
import { getSettings } from '../../lib/catalog'

type PageTitleProps = {
  title?: string
  /** Para buscadores. Sin descripción se usa el subtítulo del hero (settings). */
  description?: string
}

// React 19 sube <title> y <meta> al <head> solo, desde cualquier componente. Sin título: "Negocio · lema".
export default function PageTitle({ title, description }: PageTitleProps) {
  const { businessName, tagline, heroSubtitle } = use(
    cached('settings', getSettings),
  )
  // Los buscadores muestran ~160 caracteres; los saltos de línea de la dueña se vuelven espacios.
  const metaDescription = (description || heroSubtitle)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)
  return (
    <>
      <title>
        {title ? `${title} · ${businessName}` : `${businessName} · ${tagline}`}
      </title>
      <meta name="description" content={metaDescription} />
    </>
  )
}
