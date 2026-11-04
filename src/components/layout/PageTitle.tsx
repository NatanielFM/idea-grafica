import { use } from 'react'
import { cached } from '../../lib/cached'
import { getSettings } from '../../lib/catalog'

// React 19 sube <title> al <head> solo, desde cualquier componente. Sin título: "Negocio · lema".
export default function PageTitle({ title }: { title?: string }) {
  const { businessName, tagline } = use(cached('settings', getSettings))
  return (
    <title>
      {title ? `${title} · ${businessName}` : `${businessName} · ${tagline}`}
    </title>
  )
}
