import { use } from 'react'
import { useParams } from 'react-router'
import PageTitle from '../components/layout/PageTitle'
import { cached } from '../lib/cached'
import { getProductBySlug } from '../lib/catalog'
import NotFoundPage from './NotFoundPage'

// shortcut: solo nombre y descripción; galería, precio y stepper llegan con la parte de la página de producto.
export default function ProductPage() {
  const { slug = '' } = useParams()
  const product = use(cached(`product:${slug}`, () => getProductBySlug(slug)))
  if (!product) return <NotFoundPage />

  return (
    <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 lg:py-16">
      <PageTitle title={product.name} />
      <h1 className="text-heading font-extrabold">{product.name}</h1>
      <p className="mt-3 max-w-prose text-body-lg text-grafito">
        {product.shortDescription}
      </p>
    </div>
  )
}
