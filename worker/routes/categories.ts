import { and, asc, count, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import type { PublicCategory } from '../../src/shared/api-schema'
import { categories, productCategories, products } from '../db/schema'
import { publicCache } from '../middleware/cache'

// Una sola consulta: los INNER JOIN dejan afuera las categorías sin productos visibles
// y count() cuenta solo los visibles.
export const categoriesRoute = new Hono<{ Bindings: Env }>()
  .use(publicCache)
  .get('/', async (c) => {
    const rows = await drizzle(c.env.DB)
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
    const result: PublicCategory[] = rows.map(({ description, ...rest }) => ({
      ...rest,
      ...(description === null ? {} : { description }),
    }))
    return c.json(result)
  })
