import { use } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import CategoryChips from '../components/catalog/CategoryChips'
import EmptyState from '../components/catalog/EmptyState'
import ProductGrid from '../components/catalog/ProductGrid'
import Hero from '../components/home/Hero'
import HowToOrder from '../components/home/HowToOrder'
import PageTitle from '../components/layout/PageTitle'
import { ButtonLink } from '../components/ui/Button'
import SectionTitle from '../components/ui/SectionTitle'
import { cached } from '../lib/cached'
import { getCategories, getProducts, getSettings } from '../lib/catalog'
import { buildGeneralInquiryMessage, buildWhatsAppUrl } from '../lib/whatsapp'

const container = 'mx-auto max-w-page px-4 md:px-6 lg:px-8'
const FEATURED_LIMIT = 4

export default function HomePage() {
  const settings = use(cached('settings', getSettings))
  const categories = use(cached('categories', getCategories))
  const featured = use(
    cached('featured', () => getProducts({ featured: true })),
  ).slice(0, FEATURED_LIMIT)

  // El filtro vive en la URL (?cat=...&q=...): se puede compartir el link. Una categoría desconocida u oculta se ignora.
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q')?.trim() ?? ''
  const cat = categories.find((c) => c.slug === params.get('cat'))?.slug
  const products = use(
    cached(`catalog:${cat ?? ''}:${q}`, () =>
      getProducts({ categorySlug: cat, search: q }),
    ),
  )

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
      <PageTitle />
      <Hero settings={settings} />

      {featured.length > 0 && (
        <section
          aria-labelledby="destacados"
          className={`${container} mt-4 lg:mt-8`}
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
        className={`${container} -scroll-mt-14 py-10 lg:py-16`}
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
