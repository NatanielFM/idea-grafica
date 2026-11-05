import { and, asc, count, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import type { PublicCategory } from '../../src/shared/api-schema'
import { categories, productCategories, products } from '../db/schema'
import { publicCache } from '../middleware/cache'

// Una sola consulta: los INNER JOIN dejan afuera las categorías sin productos visibles
// y count() cuenta solo los visibles. La usan la tienda y el sitemap (seo.ts).
export async function visibleCategories(d1: D1Database) {
  const rows = await drizzle(d1)
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      sortOrder: categories.sortOrder,
      isVisible: categories.isVisible,
      productCount: count(products.id),
    })
    .from(categories)
    .innerJoin(
      productCategories,
      eq(productCategories.categoryId, categories.id),
    )
    .innerJoin(
      products,
      and(
        eq(products.id, productCategories.productId),
        eq(products.isVisible, true),
      ),
    )
    .where(eq(categories.isVisible, true))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.name))
  return rows.map(({ description, ...rest }): PublicCategory => ({
    ...rest,
    ...(description === null ? {} : { description }),
  }))
}

export const categoriesRoute = new Hono<{ Bindings: Env }>()
  .use(publicCache)
  .get('/', async (c) => c.json(await visibleCategories(c.env.DB)))
