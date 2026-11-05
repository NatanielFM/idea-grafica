import { and, asc, count, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import {
  CategoryInputSchema,
  ReorderSchema,
  type AdminCategory,
  type CategoryInput,
} from '../../src/shared/admin-schema'
import { categories, productCategories, products } from '../db/schema'
import { freeSlug } from '../db/slug'
import type { AdminEnv } from '../middleware/access'
import { ApiError } from '../middleware/errors'
import { parseBody } from '../middleware/validate'

const categoryColumns = {
  id: categories.id,
  name: categories.name,
  slug: categories.slug,
  description: categories.description,
  sortOrder: categories.sortOrder,
  isVisible: categories.isVisible,
}

type Row = Omit<AdminCategory, 'description'> & { description: string | null }

const toApi = ({ description, ...rest }: Row): AdminCategory => ({
  ...rest,
  ...(description === null ? {} : { description }),
})

const editableValues = (input: CategoryInput) => ({
  name: input.name,
  description: input.description || null,
  isVisible: input.isVisible,
})

const notFound = () => new ApiError(404, 'not_found', 'No existe esa categoría')

export const adminCategoriesRoute = new Hono<AdminEnv>()
  // Todas, también ocultas y vacías; productCount cuenta también los productos ocultos.
  .get('/', async (c) => {
    const rows = await drizzle(c.env.DB)
      .select({
        ...categoryColumns,
        productCount: count(productCategories.productId),
      })
      .from(categories)
      .leftJoin(
        productCategories,
        eq(productCategories.categoryId, categories.id),
      )
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.name))
    return c.json(rows.map(toApi))
  })
  .post('/', async (c) => {
    const input = await parseBody(CategoryInputSchema, c.req)
    const db = drizzle(c.env.DB)
    const [row] = await db
      .insert(categories)
      .values({
        ...editableValues(input),
        id: crypto.randomUUID(),
        slug: await freeSlug(db, categories, input.name, 'categoria'),
        // Al final de la lista.
        sortOrder: sql`(SELECT coalesce(max(sort_order), 0) + 1 FROM ${categories})`,
      })
      .returning(categoryColumns)
    return c.json(toApi({ ...row, productCount: 0 }), 201)
  })
  // El slug no cambia al renombrar: así no se rompen los links ya compartidos por WhatsApp o Instagram.
  .put('/:id', async (c) => {
    const input = await parseBody(CategoryInputSchema, c.req)
    const db = drizzle(c.env.DB)
    const [row] = await db
      .update(categories)
      .set(editableValues(input))
      .where(eq(categories.id, c.req.param('id')))
      .returning(categoryColumns)
    if (!row) throw notFound()
    const [{ productCount }] = await db
      .select({ productCount: count() })
      .from(productCategories)
      .where(eq(productCategories.categoryId, row.id))
    return c.json(toApi({ ...row, productCount }))
  })
  // Los productos no se borran: pierden esta categoría. Todo en un batch (una transacción de D1).
  .delete('/:id', async (c) => {
    const id = c.req.param('id')
    const db = drizzle(c.env.DB)
    const [[orphans], , , deleted] = await db.batch([
      // Los que solo estaban en esta categoría quedan sin ninguna.
      db
        .select({ n: count() })
        .from(productCategories)
        .where(
          and(
            eq(productCategories.categoryId, id),
            sql`NOT EXISTS (SELECT 1 FROM ${productCategories} other
              WHERE other.product_id = ${productCategories.productId} AND other.category_id <> ${id})`,
          ),
        ),
      db
        .update(products)
        .set({ updatedAt: new Date() })
        .where(
          inArray(
            products.id,
            sql`(SELECT product_id FROM ${productCategories} WHERE category_id = ${id})`,
          ),
        ),
      db.delete(productCategories).where(eq(productCategories.categoryId, id)),
      db
        .delete(categories)
        .where(eq(categories.id, id))
        .returning({ id: categories.id }),
    ])
    if (deleted.length === 0) throw notFound()
    return c.json({ uncategorizedProducts: orphans.n })
  })
  // Un solo UPDATE para toda la lista (json_each la recorre dentro de SQLite): sin una consulta por
  // categoría ni el tope de 100 parámetros de D1. Los ids que no existen se ignoran.
  .patch('/reorder', async (c) => {
    const list = JSON.stringify(await parseBody(ReorderSchema, c.req))
    await drizzle(c.env.DB).run(sql`
      UPDATE ${categories}
      SET sort_order = (
            SELECT json_extract(value, '$.sortOrder') FROM json_each(${list})
            WHERE json_extract(value, '$.id') = ${categories}.id
          ),
          updated_at = unixepoch()
      WHERE id IN (SELECT json_extract(value, '$.id') FROM json_each(${list}))`)
    return c.body(null, 204)
  })
