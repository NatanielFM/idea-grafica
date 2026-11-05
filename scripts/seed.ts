import { readFileSync, writeFileSync } from 'node:fs'
import { CatalogSchema, type Catalog } from '../src/shared/catalog-schema.ts'
import { toSearchText } from '../src/shared/search-text.ts'

// Genera scripts/seed.sql a partir de src/data/catalog.json. Se puede correr las veces que quieras:
// categorías, productos y settings se actualizan por clave (upsert); relaciones e imágenes de los
// productos del JSON se borran y se vuelven a insertar. No borra lo que no está en el JSON.

type Value = string | number | boolean | null | undefined

export const sqlValue = (v: Value) =>
  v === null || v === undefined
    ? 'NULL'
    : typeof v === 'boolean'
      ? String(Number(v)) // SQLite: booleanos 0/1
      : typeof v === 'number'
        ? String(v)
        : `'${v.replaceAll("'", "''")}'`

const list = (values: Value[]) => values.map(sqlValue).join(', ')

const insert = (table: string, row: Record<string, Value>) =>
  `INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${list(Object.values(row))})`

// INSERT ... ON CONFLICT DO UPDATE (y no INSERT OR REPLACE, que borra la fila y dispararía los CASCADE).
const upsert = (
  table: string,
  key: string,
  row: Record<string, Value>,
  touch = true,
) => {
  const set = Object.keys(row)
    .filter((c) => c !== key)
    .map((c) => `${c} = excluded.${c}`)
  if (touch) set.push('updated_at = unixepoch()')
  return `${insert(table, row)}\n  ON CONFLICT(${key}) DO UPDATE SET ${set.join(', ')};`
}

export function buildSeedSql(catalog: Catalog): string {
  const productIds = list(catalog.products.map((p) => p.id))
  return [
    ...catalog.categories.map((c) =>
      upsert('categories', 'id', {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        sort_order: c.sortOrder,
        is_visible: c.isVisible,
      }),
    ),
    ...catalog.products.map((p) =>
      upsert('products', 'id', {
        id: p.id,
        name: p.name,
        slug: p.slug,
        short_description: p.shortDescription,
        description: p.description,
        price: p.price,
        price_from: p.priceFrom,
        min_quantity: p.minQuantity,
        is_featured: p.isFeatured,
        is_visible: p.isVisible,
        sort_order: p.sortOrder,
        search_text: toSearchText(p),
      }),
    ),
    `DELETE FROM product_categories WHERE product_id IN (${productIds});`,
    `DELETE FROM product_images WHERE product_id IN (${productIds});`,
    ...catalog.products.flatMap((p) => [
      ...p.categoryIds.map(
        (categoryId) =>
          `${insert('product_categories', { product_id: p.id, category_id: categoryId })};`,
      ),
      ...p.images.map(
        (img) =>
          `${insert('product_images', { product_id: p.id, url: img.url, alt: img.alt, sort_order: img.sortOrder })};`,
      ),
    ]),
    ...Object.entries(catalog.settings).map(([key, value]) =>
      upsert('settings', 'key', { key, value: JSON.stringify(value) }, false),
    ),
  ].join('\n')
}

if (import.meta.main) {
  const raw = JSON.parse(
    readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'),
  )
  const catalog = CatalogSchema.parse(raw) // si el JSON no cumple los esquemas, no se genera nada
  const out = new URL('./seed.sql', import.meta.url)
  writeFileSync(out, buildSeedSql(catalog) + '\n')
  console.log(
    `seed.sql: ${catalog.categories.length} categorías, ${catalog.products.length} productos`,
  )
}
