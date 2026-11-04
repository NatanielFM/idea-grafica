import { use } from 'react'
import { Link, useParams } from 'react-router'
import PageTitle from '../components/layout/PageTitle'
import { cached } from '../lib/cached'
import { getCategories, getProducts } from '../lib/catalog'
import NotFoundPage from './NotFoundPage'

// shortcut: lista simple de links; la grilla de ProductCard llega con la parte del catálogo.
export default function CategoryPage() {
  const { slug = '' } = useParams()
  const categories = use(cached('categories', getCategories))
  const products = use(
    cached(`products:${slug}`, () => getProducts({ categorySlug: slug })),
  )
  const category = categories.find((c) => c.slug === slug)
  if (!category) return <NotFoundPage />

  return (
    <div className="mx-auto max-w-page px-4 py-10 md:px-6 lg:px-8 lg:py-16">
      <PageTitle title={category.name} />
      <h1 className="font-display text-display-sm">{category.name}</h1>
      {category.description && (
        <p className="mt-3 max-w-prose text-body-lg text-grafito">
          {category.description}
        </p>
      )}
      <ul className="mt-8 flex flex-col gap-1">
        {products.map((product) => (
          <li key={product.id}>
            <Link
              to={`/producto/${product.slug}`}
              className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
            >
              {product.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
