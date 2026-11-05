import { useSuspenseQueries } from '@tanstack/react-query'
import { useParams } from 'react-router'
import ProductGrid from '../components/catalog/ProductGrid'
import ProductGridSkeleton from '../components/catalog/ProductGridSkeleton'
import PageTitle from '../components/layout/PageTitle'
import QueryBoundary from '../components/states/QueryBoundary'
import Skeleton from '../components/ui/Skeleton'
import { categoriesQuery, productsQuery } from '../lib/queries'
import { SlugSchema } from '../shared/catalog-schema'
import NotFoundPage from './NotFoundPage'

const pageClass = 'mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 lg:py-16'

export default function CategoryPage() {
  const { slug = '' } = useParams()
  // Un slug con formato inválido ni se le pregunta a la API (respondería 400): no puede existir.
  if (!SlugSchema.safeParse(slug).success) return <NotFoundPage />
  return (
    <QueryBoundary
      fallback={
        <div className={pageClass}>
          <Skeleton className="h-12 w-64" />
          <div className="mt-8">
            <ProductGridSkeleton />
          </div>
        </div>
      }
    >
      <CategoryContent slug={slug} />
    </QueryBoundary>
  )
}

// Una categoría inexistente u oculta no está en /api/categories: cae en el 404.
function CategoryContent({ slug }: { slug: string }) {
  const [{ data: categories }, { data: products }] = useSuspenseQueries({
    queries: [categoriesQuery, productsQuery({ categorySlug: slug })],
  })
  const category = categories.find((c) => c.slug === slug)
  if (!category) return <NotFoundPage />

  return (
    <div className={pageClass}>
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
