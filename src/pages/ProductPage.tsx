import { trackEvent } from '../lib/events'
import { useQuery, useSuspenseQueries } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Price from '../components/catalog/Price'
import ProductGallery from '../components/catalog/ProductGallery'
import ProductGrid from '../components/catalog/ProductGrid'
import ProductGridSkeleton from '../components/catalog/ProductGridSkeleton'
import ProductPageSkeleton from '../components/catalog/ProductPageSkeleton'
import PageTitle from '../components/layout/PageTitle'
import QueryBoundary from '../components/states/QueryBoundary'
import Button, { ButtonLink } from '../components/ui/Button'
import { ChipLink } from '../components/ui/Chip'
import PostIt from '../components/ui/PostIt'
import QuantityStepper from '../components/ui/QuantityStepper'
import SectionTitle from '../components/ui/SectionTitle'
import { addProductToCart } from '../lib/cart-actions'
import { categoriesQuery, productQuery, relatedQuery } from '../lib/queries'
import { useProductInquiryUrl } from '../lib/use-whatsapp'
import type { Product } from '../shared/catalog-schema'
import NotFoundPage from './NotFoundPage'

// Vive aparte para que `key={product.id}` reinicie la cantidad al pasar de un producto a otro.
function PurchasePanel({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(product.minQuantity)
  const inquiryUrl = useProductInquiryUrl(product, quantity)
  const addRef = useRef<HTMLButtonElement>(null)
  // Barra fija de compra: aparece solo cuando el botón de la página queda fuera de la vista.
  const [addVisible, setAddVisible] = useState(true)

  useEffect(() => {
    const button = addRef.current
    if (!button) return
    const observer = new IntersectionObserver(([entry]) =>
      setAddVisible(entry.isIntersecting),
    )
    observer.observe(button)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div className="mt-6 flex flex-col gap-4 sm:max-w-sm">
        {product.minQuantity > 1 && (
          <PostIt>Cantidad mínima: {product.minQuantity} unidades</PostIt>
        )}
        <div>
          <p className="mb-2 text-small font-bold">Cantidad</p>
          <QuantityStepper
            value={quantity}
            onChange={setQuantity}
            min={product.minQuantity}
          />
        </div>
        <Button
          ref={addRef}
          variant="amarillo"
          className="w-full"
          onClick={() => addProductToCart(product, quantity)}
        >
          Agregar al carrito
        </Button>
        <ButtonLink
          to={inquiryUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="whatsapp"
          className="w-full"
          onClick={() => trackEvent('inquiry', [product.id])}
          aria-label={`Consultar por WhatsApp sobre ${product.name} (se abre en una pestaña nueva)`}
        >
          Consultar por WhatsApp
        </ButtonLink>
      </div>

      {/* Solo en pantallas angostas. pr-[88px] deja libre la esquina donde flota el botón de WhatsApp. */}
      {!addVisible && (
        <section
          aria-label="Comprar"
          className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t-[1.5px] border-tinta bg-papel p-4 pr-[88px] md:hidden"
        >
          <Price product={product} />
          <Button
            variant="amarillo"
            aria-label={`Agregar ${product.name} al carrito`}
            onClick={() => addProductToCart(product, quantity)}
          >
            Agregar
          </Button>
        </section>
      )}
    </>
  )
}

// Relacionados es un extra: mientras carga se ve el esqueleto y, si falla, simplemente no se muestra
// (un error acá no tiene que tapar el producto, que ya se cargó bien).
function RelatedProducts({ product }: { product: Product }) {
  const { data: related = [], isPending } = useQuery(relatedQuery(product))
  if (!isPending && related.length === 0) return null
  return (
    <section aria-labelledby="relacionados" className="mt-12 lg:mt-16">
      <SectionTitle id="relacionados">Productos relacionados</SectionTitle>
      <div className="mt-6">
        {isPending ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <ProductGrid products={related} />
        )}
      </div>
    </section>
  )
}

export default function ProductPage() {
  const { slug = '' } = useParams()
  return (
    <QueryBoundary fallback={<ProductPageSkeleton />}>
      <ProductContent slug={slug} />
    </QueryBoundary>
  )
}

function ProductContent({ slug }: { slug: string }) {
  const [{ data: product }, { data: categories }] = useSuspenseQueries({
    queries: [productQuery(slug), categoriesQuery],
  })
  // Un producto oculto o inexistente da 404 en la API (getProductBySlug devuelve null): cae en la página 404.
  if (!product) return <NotFoundPage />

  // Solo categorías visibles (las ocultas no tienen página); sin ninguna, las migas se acortan.
  const productCategories = categories.filter((c) =>
    product.categoryIds.includes(c.id),
  )
  const crumbs = [
    { label: 'Inicio', to: '/' },
    ...productCategories
      .slice(0, 1)
      .map((c) => ({ label: c.name, to: `/categoria/${c.slug}` })),
  ]

  return (
    <div className="mx-auto max-w-page px-4 py-6 md:px-6 lg:px-8 lg:py-10">
      <PageTitle title={product.name} description={product.description} />

      <nav aria-label="Migas de pan">
        <ol className="flex flex-wrap items-center gap-x-2 text-small text-grafito">
          {crumbs.map((crumb, i) => (
            <li key={crumb.to} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {/* El ::after ensancha el área táctil a 44px sin mover el texto ("Inicio" mide 32px) */}
              <Link
                to={crumb.to}
                className="relative inline-flex min-h-11 items-center underline underline-offset-4 after:absolute after:inset-y-0 after:-inset-x-1.5 after:content-['']"
              >
                {crumb.label}
              </Link>
            </li>
          ))}
          {/* El separador va pegado al ítem que sigue: si la línea se corta, la barra no queda colgada */}
          <li
            aria-current="page"
            className="flex items-center gap-2 font-bold text-tinta"
          >
            <span aria-hidden="true">/</span>
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="mt-2 grid gap-8 md:grid-cols-[55fr_45fr] lg:gap-12">
        <ProductGallery key={product.id} images={product.images} />

        <div>
          <h1 className="text-heading font-extrabold">{product.name}</h1>
          <div className="mt-3">
            <Price product={product} size="lg" />
          </div>

          {productCategories.length > 0 && (
            <ul aria-label="Categorías" className="mt-4 flex flex-wrap gap-2">
              {productCategories.map((c) => (
                <li key={c.id}>
                  <ChipLink to={`/categoria/${c.slug}`}>{c.name}</ChipLink>
                </li>
              ))}
            </ul>
          )}

          {/* whitespace-pre-line respeta los saltos de línea que escribió la dueña */}
          <p className="mt-6 max-w-prose whitespace-pre-line text-body">
            {product.description}
          </p>

          <PurchasePanel key={product.id} product={product} />
        </div>
      </div>

      <RelatedProducts product={product} />
    </div>
  )
}
