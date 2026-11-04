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
import { whatsappUrl } from '../lib/whatsapp'

const container = 'mx-auto max-w-page px-4 md:px-6 lg:px-8'

export default function HomePage() {
  const settings = use(cached('settings', getSettings))
  const categories = use(cached('categories', getCategories))
  const featured = use(
    cached('featured', () => getProducts({ featured: true })),
  )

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

  // Cambiar de chip conserva la búsqueda y baja al catálogo, que es donde se ve el resultado.
  const selectCategory = (slug: string | undefined) => {
    const next = new URLSearchParams()
    if (slug) next.set('cat', slug)
    if (q) next.set('q', q)
    navigate({ pathname: '/', search: next.toString(), hash: '#catalogo' })
  }

  return (
    <>
      <PageTitle />
      <Hero settings={settings} />

      <section aria-label="Categorías" className={container}>
        <CategoryChips
          categories={categories}
          active={cat}
          onSelect={selectCategory}
        />
      </section>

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

      <section
        id="catalogo"
        aria-labelledby="titulo-catalogo"
        className={`${container} scroll-mt-20 py-10 lg:py-16`}
      >
        <SectionTitle id="titulo-catalogo">Catálogo</SectionTitle>
        <p role="status" className="mt-3 text-small text-grafito">
          {q
            ? `${products.length} resultados para “${q}”`
            : `${products.length} productos`}
        </p>
        <div className="mt-6">
          {products.length > 0 ? (
            <ProductGrid products={products} />
          ) : (
            <EmptyState message="No encontramos eso, pero seguro lo podemos hacer">
              <ButtonLink
                variant="whatsapp"
                to={whatsappUrl(
                  settings.whatsappNumber,
                  q
                    ? `Hola! Estoy buscando "${q}" y no lo encontré en el catálogo. ¿Me ayudan?`
                    : 'Hola! Quería hacer una consulta.',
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
          )}
        </div>
      </section>
    </>
  )
}
