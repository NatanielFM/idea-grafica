import { and, asc, count, eq, inArray, sql } from 'drizzle-orm'
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import {
  ProductsQuerySchema,
  type ProductList,
  type ProductsQuery,
} from '../../src/shared/api-schema'
import type { AdminProduct } from '../../src/shared/admin-schema'
import type { Product } from '../../src/shared/catalog-schema'
import { searchWords } from '../../src/shared/search-text'
import {
  categories,
  productCategories,
  productImages,
  products,
} from '../db/schema'
import { publicCache } from '../middleware/cache'
import { ApiError } from '../middleware/errors'
import { parseQuery } from '../middleware/validate'

export type Db = DrizzleD1Database

export const productColumns = {
  id: products.id,
  name: products.name,
  slug: products.slug,
  shortDescription: products.shortDescription,
  description: products.description,
  price: products.price,
  priceFrom: products.priceFrom,
  minQuantity: products.minQuantity,
  isFeatured: products.isFeatured,
  isVisible: products.isVisible,
  sortOrder: products.sortOrder,
}

// Con la misma sortOrder (hay una numeración por categoría) desempata el orden de carga.
export const productOrder = [asc(products.sortOrder), sql`${products}.rowid`]

// % y _ son comodines de LIKE: se escapan para que "100%" busque ese texto y no "todo".
export const likeWord = (word: string) =>
  sql`${products.searchText} LIKE ${`%${word.replace(/[!%_]/g, '!$&')}%`} ESCAPE '!'`

function listFilter({ category, q, featured }: ProductsQuery) {
  return and(
    eq(products.isVisible, true),
    featured ? eq(products.isFeatured, true) : undefined,
    // Una categoría inexistente u oculta no deja ningún producto.
    category
      ? inArray(
          products.id,
          sql`(SELECT ${productCategories.productId} FROM ${productCategories}
            JOIN ${categories} ON ${categories.id} = ${productCategories.categoryId}
            WHERE ${categories.slug} = ${category} AND ${categories.isVisible} = 1)`,
        )
      : undefined,
    ...(q ? searchWords(q).map(likeWord) : []),
  )
}

// Sin N+1: para toda la página se traen imágenes y categorías en UNA consulta cada una (las dos en un batch).
// Máximo 100 ids por consulta = el tope de parámetros de D1; por eso no llevan más filtros con parámetros.
// El panel pide también las categorías ocultas; la tienda no.
export async function withRelations(
  db: Db,
  rows: Omit<Product, 'categoryIds' | 'images'>[],
  { includeHiddenCategories = false } = {},
): Promise<AdminProduct[]> {
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const [images, links] = await db.batch([
    db
      .select({
        productId: productImages.productId,
        url: productImages.url,
        thumbUrl: productImages.thumbUrl,
        r2Key: productImages.r2Key,
        alt: productImages.alt,
        sortOrder: productImages.sortOrder,
      })
      .from(productImages)
      .where(inArray(productImages.productId, ids))
      .orderBy(asc(productImages.sortOrder), asc(productImages.id)),
    db
      .select({
        productId: productCategories.productId,
        categoryId: productCategories.categoryId,
      })
      .from(productCategories)
      .innerJoin(categories, eq(categories.id, productCategories.categoryId))
      .where(
        and(
          inArray(productCategories.productId, ids),
          includeHiddenCategories
            ? undefined
            : sql`${categories.isVisible} = 1`,
        ),
      )
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
  ])
  // shortcut: agrupa a mano (Map.groupBy no está en la lib de TS del proyecto); alcanza para páginas de 100 productos.
  const group = <T extends { productId: string }>(list: T[]) => {
    const map = new Map<string, T[]>()
    for (const item of list)
      map.set(item.productId, [...(map.get(item.productId) ?? []), item])
    return map
  }
  const imagesByProduct = group(images)
  const linksByProduct = group(links)
  return rows.map((row) => ({
    ...row,
    categoryIds: (linksByProduct.get(row.id) ?? []).map((l) => l.categoryId),
    images: (imagesByProduct.get(row.id) ?? []).map(
      ({ url, thumbUrl, r2Key, alt, sortOrder }) => ({
        url,
        thumbUrl,
        r2Key,
        alt,
        sortOrder,
      }),
    ),
  }))
}

// La tienda no ve los datos de R2 de las imágenes.
const toPublic = ({ images, ...product }: AdminProduct): Product => ({
  ...product,
  images: images.map(({ url, thumbUrl, alt, sortOrder }) => ({
    url,
    ...(thumbUrl ? { thumbUrl } : {}),
    alt,
    sortOrder,
  })),
})

// Un producto visible con sus imágenes y categorías visibles, como lo ve la tienda (también para las etiquetas de seo.ts).
export async function findVisibleProduct(db: Db, slug: string) {
  const [row] = await db
    .select(productColumns)
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isVisible, true)))
    .limit(1)
  if (!row) return undefined
  const [product] = await withRelations(db, [row])
  return toPublic(product)
}

export const productsRoute = new Hono<{ Bindings: Env }>()
  .use(publicCache)
  .get('/', async (c) => {
    const query = parseQuery(ProductsQuerySchema, c.req.query())
    const db = drizzle(c.env.DB)
    const where = listFilter(query)
    const [[{ total }], rows] = await db.batch([
      db.select({ total: count() }).from(products).where(where),
      db
        .select(productColumns)
        .from(products)
        .where(where)
        .orderBy(...productOrder)
        .limit(query.limit)
        .offset((query.page - 1) * query.limit),
    ])
    const body: ProductList = {
      items: (await withRelations(db, rows)).map(toPublic),
      total,
      page: query.page,
      limit: query.limit,
    }
    return c.json(body)
  })
  .get('/:slug', async (c) => {
    const product = await findVisibleProduct(
      drizzle(c.env.DB),
      c.req.param('slug'),
    )
    if (!product) throw new ApiError(404, 'not_found', 'No existe ese producto')
    return c.json(product)
  })
