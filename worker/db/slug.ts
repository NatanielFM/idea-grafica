import { eq, like, or } from 'drizzle-orm'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import { slugify, uniqueSlug } from '../../src/shared/slug'
import type { categories, products } from './schema'

// shortcut: dos altas simultáneas con el mismo nombre podrían elegir el mismo slug y la segunda daría 500
// (slug es UNIQUE); con una sola persona cargando no pasa. Si hiciera falta, reintentar ante ese error.
export async function freeSlug(
  db: DrizzleD1Database,
  table: typeof products | typeof categories,
  name: string,
  fallback: string,
) {
  const base = slugify(name) || fallback
  const taken = await db
    .select({ slug: table.slug })
    .from(table)
    .where(or(eq(table.slug, base), like(table.slug, `${base}-%`)))
  return uniqueSlug(
    base,
    taken.map((r) => r.slug),
  )
}
