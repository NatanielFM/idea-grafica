import { useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import CategoryChips from '../components/catalog/CategoryChips'
import CategoryChipsSkeleton from '../components/catalog/CategoryChipsSkeleton'
import EmptyState from '../components/catalog/EmptyState'
import ProductGrid from '../components/catalog/ProductGrid'
import ProductGridSkeleton from '../components/catalog/ProductGridSkeleton'
import Hero from '../components/home/Hero'
import HowToOrder from '../components/home/HowToOrder'
import PageTitle from '../components/layout/PageTitle'
import QueryBoundary from '../components/states/QueryBoundary'
import { ButtonLink } from '../components/ui/Button'
import SectionTitle from '../components/ui/SectionTitle'
import Skeleton from '../components/ui/Skeleton'
import { categoriesQuery, productsQuery } from '../lib/queries'
import { useSettings } from '../lib/use-whatsapp'
import { buildGeneralInquiryMessage, buildWhatsAppUrl } from '../lib/whatsapp'
import { SlugSchema } from '../shared/catalog-schema'

const container = 'mx-auto max-w-page px-4 md:px-6 lg:px-8'
const FEATURED_LIMIT = 4
const sectionSpacing = '-scroll-mt-14 py-10 lg:py-16'

export default function HomePage() {
  const settings = useSettings()
  return (
    <>
      <PageTitle />
      <Hero settings={settings} />
      {/* Destacados, "Cómo pedir" y catálogo cargan juntos: si el pedido falla, un solo error y un solo Reintentar */}
      <QueryBoundary fallback={<HomeSkeleton />}>
        <HomeContent />
      </QueryBoundary>
    </>
  )
}

// Misma estructura que HomeContent, con "Cómo pedir" real (no depende de la API).
function HomeSkeleton() {
  return (
    <>
      <section className={`${container} mt-10 lg:mt-16`}>
        <Skeleton className="h-10 w-48" />
        <div className="mt-6">
          <ProductGridSkeleton count={FEATURED_LIMIT} />
        </div>
      </section>
      <div className="mt-10 lg:mt-16">
        <HowToOrder />
      </div>
      <section id="catalogo" className={`${container} ${sectionSpacing}`}>
        <Skeleton className="h-10 w-40" />
        <div className="mt-7">
          <CategoryChipsSkeleton />
        </div>
        <div className="mt-6">
          <ProductGridSkeleton />
        </div>
      </section>
    </>
  )
}

function HomeContent() {
  const settings = useSettings()

  // El filtro vive en la URL (?cat=...&q=...): se puede compartir el link.
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q')?.trim() ?? ''
  const requestedCat = SlugSchema.safeParse(params.get('cat')).data

  // Se piden juntos (en paralelo) categorías, productos y destacados. La categoría pedida se usa para filtrar
  // enseguida; abajo se comprueba que exista y sea visible.
  const [{ data: categories }, , { data: allFeatured }] = useSuspenseQueries({
    queries: [
      categoriesQuery,
      productsQuery({ categorySlug: requestedCat, search: q }),
      productsQuery({ featured: true }),
    ],
  })
  // Una categoría desconocida u oculta se ignora. Si es válida, esta consulta ya está en el caché (no pide de nuevo).
  const cat = categories.find((c) => c.slug === requestedCat)?.slug
  const { data: products } = useSuspenseQuery(
    productsQuery({ categorySlug: cat, search: q }),
  )
  const featured = allFeatured.slice(0, FEATURED_LIMIT)

  // Cambiar de chip conserva la búsqueda y no mueve el scroll: los chips ya están dentro del catálogo.
  const selectCategory = (slug: string | undefined) => {
    const next = new URLSearchParams()
    if (slug) next.set('cat', slug)
    if (q) next.set('q', q)
    navigate({ search: next.toString() }, { preventScrollReset: true })
  }

  // Sin filtro, el catálogo no repite lo que ya se vio en Destacados.
  const isFiltered = Boolean(cat || q)
  const shown = isFiltered
    ? products
    : products.filter((p) => !featured.some((f) => f.id === p.id))

  return (
    <>
      {featured.length > 0 && (
        <section
          aria-labelledby="destacados"
          className={`${container} mt-10 lg:mt-16`}
        >
          <SectionTitle id="destacados" note="los más pedidos ♡">
            Destacados
          </SectionTitle>
          <div className="mt-6">
            <ProductGrid products={featured} />
          </div>
        </section>
      )}

      <div className="mt-10 lg:mt-16">
        <HowToOrder />
      </div>

      {/* -scroll-mt-14 descuenta parte del scroll-padding-top de 136px: el link #catalogo cae justo bajo el header, como antes */}
      <section
        id="catalogo"
        aria-labelledby="titulo-catalogo"
        className={`${container} ${sectionSpacing}`}
      >
        <SectionTitle id="titulo-catalogo">Catálogo</SectionTitle>
        {/* Pegajosos: quedan bajo el header mientras se recorre la grilla */}
        <div className="sticky top-16 z-10 mt-4 bg-papel py-3">
          <CategoryChips
            categories={categories}
            active={cat}
            onSelect={selectCategory}
          />
        </div>
        <p role="status" className="mt-2 text-small text-grafito">
          {q
            ? `${shown.length} resultados para “${q}”`
            : isFiltered
              ? `${shown.length} productos`
              : `${shown.length} productos más, además de los destacados`}
        </p>
        <div className="mt-4">
          {products.length === 0 ? (
            <EmptyState message="No encontramos eso, pero seguro lo podemos hacer">
              <ButtonLink
                variant="whatsapp"
                to={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  q
                    ? `Hola! Estoy buscando "${q}" y no lo encontré en el catálogo. ¿Me ayudan?`
                    : buildGeneralInquiryMessage(settings.businessName),
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar por WhatsApp
              </ButtonLink>
              <ButtonLink variant="contorno" to="/#catalogo">
                Ver todos los productos
              </ButtonLink>
            </EmptyState>
          ) : (
            <ProductGrid products={shown} />
          )}
        </div>
      </section>
    </>
  )
}
