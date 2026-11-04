import { describe, expect, it } from 'vitest'
import { createCatalog, getCategories, getProducts } from './catalog'

const settings = {
  businessName: 'Idea Gráfica',
  tagline: 'Hacemos realidad tus ideas',
  whatsappNumber: '5493765497890',
  instagramUrl: 'https://www.instagram.com/ideagraficaposadas/',
  marqueeMessages: ['Aviso'],
  heroTitle: 'Hola',
  heroSubtitle: '',
}

const category = (id: string, sortOrder: number, isVisible = true) => ({
  id,
  name: id,
  slug: id,
  sortOrder,
  isVisible,
})

const product = (
  id: string,
  name: string,
  extra: Record<string, unknown> = {},
) => ({
  id,
  name,
  slug: id,
  shortDescription: '',
  description: '',
  price: null,
  priceFrom: false,
  categoryIds: ['tarjetas'],
  images: [],
  isFeatured: false,
  isVisible: true,
  sortOrder: 0,
  ...extra,
})

const catalog = createCatalog({
  settings,
  categories: [
    category('bolsas', 2),
    category('tarjetas', 1),
    category('oculta', 3, false),
    category('vacia', 4), // solo tiene un producto oculto
  ],
  products: [
    product('tarjeton', 'Tarjetón de 15', { sortOrder: 2, isFeatured: true }),
    product('tarjetas', 'TARJETAS PERSONALES', { sortOrder: 1 }),
    product('bolsa', 'Bolsa kraft', {
      categoryIds: ['bolsas', 'oculta'],
      sortOrder: 3,
    }),
    product('escondido', 'Tarjeta oculta', {
      isVisible: false,
      categoryIds: ['vacia'],
    }),
    product('con-fotos', 'Taza', {
      categoryIds: [],
      sortOrder: 4,
      images: [
        { url: '/b.svg', alt: 'b', sortOrder: 2 },
        { url: '/a.svg', alt: 'a', sortOrder: 1 },
      ],
    }),
  ],
})

const slugs = (list: { slug: string }[]) => list.map((x) => x.slug)

describe('catalog', () => {
  it('solo devuelve productos visibles', async () => {
    expect(slugs(await catalog.getProducts())).not.toContain('escondido')
    expect(await catalog.getProductBySlug('escondido')).toBeNull()
  })

  it('solo devuelve categorías visibles', async () => {
    expect(slugs(await catalog.getCategories())).not.toContain('oculta')
    expect(await catalog.getProducts({ categorySlug: 'oculta' })).toEqual([])
  })

  it('no devuelve categorías sin productos visibles', async () => {
    expect(slugs(await catalog.getCategories())).not.toContain('vacia')
  })

  it('ordena categorías, productos e imágenes por sortOrder', async () => {
    expect(slugs(await catalog.getCategories())).toEqual(['tarjetas', 'bolsas'])
    expect(slugs(await catalog.getProducts())).toEqual([
      'tarjetas',
      'tarjeton',
      'bolsa',
      'con-fotos',
    ])
    const taza = await catalog.getProductBySlug('con-fotos')
    expect(taza?.images.map((i) => i.url)).toEqual(['/a.svg', '/b.svg'])
  })

  it('la búsqueda ignora mayúsculas y tildes', async () => {
    expect(slugs(await catalog.getProducts({ search: 'tarjeta' }))).toEqual([
      'tarjetas',
      'tarjeton',
    ])
    expect(slugs(await catalog.getProducts({ search: 'TARJETÓN' }))).toEqual([
      'tarjeton',
    ])
    expect(
      slugs(await catalog.getProducts({ search: 'tarjeta personales' })),
    ).toEqual(['tarjetas'])
  })

  it('filtra por categoría y por destacados', async () => {
    expect(
      slugs(await catalog.getProducts({ categorySlug: 'bolsas' })),
    ).toEqual(['bolsa'])
    expect(slugs(await catalog.getProducts({ featured: true }))).toEqual([
      'tarjeton',
    ])
  })

  it('relacionados comparten categoría y excluyen al propio producto', async () => {
    const tarjetas = (await catalog.getProductBySlug('tarjetas'))!
    expect(slugs(await catalog.getRelatedProducts(tarjetas))).toEqual([
      'tarjeton',
    ])
  })

  it('rechaza datos inválidos', () => {
    expect(() =>
      createCatalog({
        settings,
        categories: [],
        products: [product('x', 'X')],
      }),
    ).toThrow()
    expect(() =>
      createCatalog({
        settings,
        categories: [category('tarjetas', 1)],
        products: [product('x', 'X', { priceFrom: true })],
      }),
    ).toThrow()
  })

  it('el catalog.json real es válido y cumple las reglas', async () => {
    expect((await getProducts()).length).toBe(15)
    expect(slugs(await getCategories())).not.toContain('almanaques')
  })
})
