import { drizzle } from 'drizzle-orm/d1'
import { toSearchText } from '../../src/shared/search-text'
import {
  categories,
  productCategories,
  productImages,
  products,
  settings,
} from '../db/schema'

// Datos de prueba chicos que cubren las reglas: visibles/ocultos, categoría vacía, producto sin categoría,
// imágenes desordenadas, precio en sus tres formas.
type P = {
  id: string
  name: string
  sortOrder: number
  cats?: string[]
  extra?: Partial<typeof products.$inferInsert>
}

const productRows: P[] = [
  {
    id: 'tarjetas',
    name: 'Tarjetas personales',
    sortOrder: 1,
    cats: ['tarjetas'],
    extra: { price: 9000 },
  },
  {
    id: 'tarjeton',
    name: 'Tarjetón de 15',
    sortOrder: 2,
    cats: ['tarjetas'],
    extra: { isFeatured: true, price: 5000, priceFrom: true, minQuantity: 10 },
  },
  {
    id: 'bolsa',
    name: 'Bolsa kraft',
    sortOrder: 3,
    cats: ['bolsas', 'oculta'],
    extra: { isFeatured: true },
  },
  {
    id: 'escondido',
    name: 'Tarjeta secreta',
    sortOrder: 4,
    cats: ['vacia'],
    extra: { isVisible: false },
  },
  { id: 'taza', name: 'Taza 100% ñoña', sortOrder: 5 },
]

export async function seedTestData(d1: D1Database) {
  const db = drizzle(d1)
  await db.batch([
    db.delete(products),
    db.delete(categories),
    db.delete(settings),
    db.insert(categories).values([
      { id: 'bolsas', name: 'Bolsas', slug: 'bolsas', sortOrder: 2 },
      {
        id: 'tarjetas',
        name: 'Tarjetas',
        slug: 'tarjetas',
        description: 'Para eventos',
        sortOrder: 1,
      },
      {
        id: 'oculta',
        name: 'Oculta',
        slug: 'oculta',
        sortOrder: 3,
        isVisible: false,
      },
      { id: 'vacia', name: 'Vacía', slug: 'vacia', sortOrder: 4 },
    ]),
    db.insert(products).values(
      productRows.map(({ id, name, sortOrder, extra }) => ({
        id,
        name,
        slug: id,
        sortOrder,
        searchText: toSearchText({
          name,
          shortDescription: '',
          description: '',
        }),
        ...extra,
      })),
    ),
    db
      .insert(productCategories)
      .values(
        productRows.flatMap((p) =>
          (p.cats ?? []).map((categoryId) => ({ productId: p.id, categoryId })),
        ),
      ),
    db.insert(productImages).values([
      { productId: 'taza', url: '/b.svg', alt: 'segunda', sortOrder: 2 },
      { productId: 'taza', url: '/a.svg', alt: 'primera', sortOrder: 1 },
      { productId: 'escondido', url: '/x.svg', alt: 'oculta', sortOrder: 1 },
    ]),
    db.insert(settings).values([
      { key: 'businessName', value: 'Idea Gráfica' },
      { key: 'tagline', value: 'Hacemos realidad tus ideas' },
      { key: 'whatsappNumber', value: '5493765497890' },
      {
        key: 'instagramUrl',
        value: 'https://www.instagram.com/ideagraficaposadas/',
      },
      { key: 'marqueeMessages', value: ['Aviso 1', 'Aviso 2'] },
      { key: 'heroTitle', value: 'Hola' },
      { key: 'heroSubtitle', value: 'Subtítulo' },
    ]),
  ])
}
