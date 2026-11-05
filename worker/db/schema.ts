import { sql } from 'drizzle-orm'
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core'

// SQLite no tiene BOOLEAN ni DATETIME: los booleanos son INTEGER 0/1 y las fechas INTEGER (segundos Unix).
// Drizzle los convierte solo a boolean y Date con `mode`.
const bool = (name: string) => integer(name, { mode: 'boolean' })

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
}

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  isVisible: bool('is_visible').notNull().default(true),
  ...timestamps,
})

export const products = sqliteTable(
  'products',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull().default(''),
    price: integer('price'), // pesos enteros; null = "Precio a consultar"
    priceFrom: bool('price_from').notNull().default(false),
    minQuantity: integer('min_quantity').notNull().default(1),
    isFeatured: bool('is_featured').notNull().default(false),
    isVisible: bool('is_visible').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    searchText: text('search_text').notNull().default(''), // ver toSearchText en src/shared
    ...timestamps,
  },
  (t) => [index('products_visible_sort_idx').on(t.isVisible, t.sortOrder)],
)

export const productCategories = sqliteTable(
  'product_categories',
  {
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.categoryId] }),
    index('product_categories_category_idx').on(t.categoryId),
  ],
)

export const productImages = sqliteTable('product_images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  thumbUrl: text('thumb_url'),
  r2Key: text('r2_key'),
  alt: text('alt').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).notNull(), // JSON guardado como TEXT
})

// Cuántas veces se tocó "Confirmar pedido" y "Consultar": una fila por día (hora de Argentina) y producto, con
// product_id '' para el total del día (un pedido con 3 productos suma 1 pedido, no 3). Agregada a propósito: cada
// clic suma 1 a una fila del día y nunca crea una fila por clic (D1 gratis: 100.000 filas escritas por día).
// Sin clave foránea: si se borra un producto, su historia queda.
export const dailyStats = sqliteTable(
  'daily_stats',
  {
    day: text('day').notNull(), // AAAA-MM-DD
    productId: text('product_id').notNull(),
    orders: integer('orders').notNull().default(0),
    inquiries: integer('inquiries').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.productId] })],
)
