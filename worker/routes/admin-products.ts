import { and, count, eq, inArray, ne, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import {
  AdminProductsQuerySchema,
  ProductInputSchema,
  ProductPatchSchema,
  type AdminProductList,
  type AdminProductsQuery,
  type ProductInput,
} from '../../src/shared/admin-schema'
import { searchWords, toSearchText } from '../../src/shared/search-text'
import {
  categories,
  productCategories,
  productImages,
  products,
} from '../db/schema'
import { freeSlug } from '../db/slug'
import type { AdminEnv } from '../middleware/access'
import { ApiError } from '../middleware/errors'
import { parseBody, parseQuery } from '../middleware/validate'
import {
  likeWord,
  productColumns,
  productOrder,
  withRelations,
  type Db,
} from './products'
import { deleteUnusedImages } from './images'

const notFound = () => new ApiError(404, 'not_found', 'No existe ese producto')

function adminFilter({
  q,
  category,
  uncategorized,
  visibility,
}: AdminProductsQuery) {
  return and(
    visibility ? eq(products.isVisible, visibility === 'visible') : undefined,
    category
      ? inArray(
          products.id,
          sql`(SELECT product_id FROM ${productCategories} WHERE category_id = ${category})`,
        )
      : undefined,
    uncategorized
      ? sql`${products.id} NOT IN (SELECT product_id FROM ${productCategories})`
      : undefined,
    ...(q ? searchWords(q).map(likeWord) : []),
  )
}

async function getProduct(db: Db, id: string) {
  const [row] = await db
    .select(productColumns)
    .from(products)
    .where(eq(products.id, id))
    .limit(1)
  if (!row) throw notFound()
  const [product] = await withRelations(db, [row], {
    includeHiddenCategories: true,
  })
  return product
}

async function assertCategoriesExist(db: Db, ids: string[]) {
  if (ids.length === 0) return
  const [{ found }] = await db
    .select({ found: count() })
    .from(categories)
    .where(inArray(categories.id, ids))
  if (found !== ids.length)
    throw new ApiError(
      400,
      'invalid_body',
      'Alguna de las categorías no existe',
    )
}

// Con slug explícito se comprueba que no lo use otro producto (409); sin él, al crear se elige uno libre.
async function chooseSlug(db: Db, input: ProductInput, id?: string) {
  if (!input.slug) return freeSlug(db, products, input.name, 'producto')
  const [clash] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(eq(products.slug, input.slug), id ? ne(products.id, id) : undefined),
    )
    .limit(1)
  if (clash)
    throw new ApiError(409, 'slug_taken', 'Ese link ya lo usa otro producto')
  return input.slug
}

// Columnas de products que vienen del formulario. search_text se recalcula en cada escritura;
// updated_at lo pone Drizzle en cada update (schema.ts, $onUpdate).
const productValues = (p: ProductInput) => ({
  name: p.name,
  shortDescription: p.shortDescription,
  description: p.description,
  price: p.price,
  priceFrom: p.priceFrom,
  minQuantity: p.minQuantity,
  isFeatured: p.isFeatured,
  isVisible: p.isVisible,
  sortOrder: p.sortOrder,
  searchText: toSearchText(p),
})

// Categorías e imágenes se reemplazan enteras: se borran las anteriores y se insertan las del formulario.
const relationWrites = (db: Db, productId: string, p: ProductInput) => [
  db
    .delete(productCategories)
    .where(eq(productCategories.productId, productId)),
  db.delete(productImages).where(eq(productImages.productId, productId)),
  ...(p.categoryIds.length > 0
    ? [
        db
          .insert(productCategories)
          .values(
            p.categoryIds.map((categoryId) => ({ productId, categoryId })),
          ),
      ]
    : []),
  ...(p.images.length > 0
    ? [
        db
          .insert(productImages)
          .values(p.images.map((image) => ({ ...image, productId }))),
      ]
    : []),
]

async function createProduct(db: Db, input: ProductInput) {
  await assertCategoriesExist(db, input.categoryIds)
  const id = crypto.randomUUID()
  const slug = await chooseSlug(db, input)
  await db.batch([
    db.insert(products).values({ ...productValues(input), id, slug }),
    ...relationWrites(db, id, input),
  ])
  return getProduct(db, id)
}

export const adminProductsRoute = new Hono<AdminEnv>()
  // Todos, también los ocultos, con las categorías ocultas incluidas.
  .get('/', async (c) => {
    const query = parseQuery(AdminProductsQuerySchema, c.req.query())
    const db = drizzle(c.env.DB)
    const where = adminFilter(query)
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
    const body: AdminProductList = {
      items: await withRelations(db, rows, { includeHiddenCategories: true }),
      total,
      page: query.page,
      limit: query.limit,
    }
    return c.json(body)
  })
  .get('/:id', async (c) =>
    c.json(await getProduct(drizzle(c.env.DB), c.req.param('id'))),
  )
  .post('/', async (c) => {
    const input = await parseBody(ProductInputSchema, c.req)
    return c.json(await createProduct(drizzle(c.env.DB), input), 201)
  })
  // Como en las categorías, el slug no cambia al renombrar (solo cambia si el formulario manda uno distinto).
  .put('/:id', async (c) => {
    const input = await parseBody(ProductInputSchema, c.req)
    const db = drizzle(c.env.DB)
    const id = c.req.param('id')
    const before = await getProduct(db, id)
    await assertCategoriesExist(db, input.categoryIds)
    const slug =
      input.slug && input.slug !== before.slug
        ? await chooseSlug(db, input, id)
        : undefined
    await db.batch([
      db
        .update(products)
        .set({ ...productValues(input), ...(slug && { slug }) })
        .where(eq(products.id, id)),
      ...relationWrites(db, id, input),
    ])
    // Las fotos que se sacaron del producto se borran de R2.
    await deleteUnusedImages(
      c.env,
      before.images.map((i) => i.r2Key),
    )
    return c.json(await getProduct(db, id))
  })
  .delete('/:id', async (c) => {
    const db = drizzle(c.env.DB)
    const id = c.req.param('id')
    const { images } = await getProduct(db, id)
    await db.batch([
      db.delete(productCategories).where(eq(productCategories.productId, id)),
      db.delete(productImages).where(eq(productImages.productId, id)),
      db.delete(products).where(eq(products.id, id)),
    ])
    await deleteUnusedImages(
      c.env,
      images.map((i) => i.r2Key),
    )
    return c.body(null, 204)
  })
  // Copia oculta, con las mismas categorías e imágenes.
  .post('/:id/duplicate', async (c) => {
    const db = drizzle(c.env.DB)
    const original = await getProduct(db, c.req.param('id'))
    const copy = await createProduct(db, {
      ...original,
      name: `${original.name} (copia)`,
      slug: undefined, // la copia recibe su propio link
      isVisible: false,
    })
    return c.json(copy, 201)
  })
  .patch('/:id', async (c) => {
    const patch = await parseBody(ProductPatchSchema, c.req)
    const db = drizzle(c.env.DB)
    const [row] = await db
      .update(products)
      .set(patch)
      .where(eq(products.id, c.req.param('id')))
      .returning({ id: products.id })
    if (!row) throw notFound()
    return c.json(await getProduct(db, row.id))
  })
