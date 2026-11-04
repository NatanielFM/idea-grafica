import { use } from 'react'
import { useParams } from 'react-router'
import ProductGrid from '../components/catalog/ProductGrid'
import PageTitle from '../components/layout/PageTitle'
import { cached } from '../lib/cached'
import { getCategories, getProducts } from '../lib/catalog'
import NotFoundPage from './NotFoundPage'

// Una categoría inexistente u oculta no está en getCategories(): cae en el 404.
export default function CategoryPage() {
  const { slug = '' } = useParams()
  const categories = use(cached('categories', getCategories))
  const products = use(
    cached(`catalog:${slug}:`, () => getProducts({ categorySlug: slug })),
  )
  const category = categories.find((c) => c.slug === slug)
  if (!category) return <NotFoundPage />

  return (
    <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 lg:py-16">
      <PageTitle title={category.name} description={category.description} />
      <h1 className="font-display text-display-sm">{category.name}</h1>
      {category.description && (
        <p className="mt-3 max-w-prose text-body-lg text-grafito">
          {category.description}
        </p>
      )}
      <h2 className="sr-only">Productos</h2>
      <div className="mt-8">
        <ProductGrid products={products} priority />
      </div>
    </div>
  )
}
