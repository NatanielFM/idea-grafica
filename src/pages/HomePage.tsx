import { use } from 'react'
import PageTitle from '../components/layout/PageTitle'
import { cached } from '../lib/cached'
import { getSettings } from '../lib/catalog'

export default function HomePage() {
  const { heroTitle } = use(cached('settings', getSettings))
  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-6 lg:px-8">
      <PageTitle />
      <h1 className="font-display text-display-lg">{heroTitle}</h1>
    </div>
  )
}
