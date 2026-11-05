import { z } from 'zod'
import { CategorySchema, ProductSchema, SlugSchema } from './catalog-schema'

// Contrato de la API pública (/api/*): el Worker valida lo que entra con ProductsQuerySchema
// y el frontend valida lo que vuelve con los demás. Es el equivalente a los DTOs compartidos.

export const MAX_PAGE_SIZE = 100
// Cada palabra de la búsqueda es un parámetro SQL y D1 admite 100 por consulta.
export const MAX_QUERY_LENGTH = 80

// Los query params llegan siempre como texto: z.coerce los convierte a número.
export const ProductsQuerySchema = z.object({
  category: SlugSchema.optional(),
  q: z.string().trim().max(MAX_QUERY_LENGTH).optional(),
  featured: z.literal('1').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(24),
})

export const PublicCategorySchema = CategorySchema.extend({
  /** Productos visibles de la categoría. */
  productCount: z.number().int().positive(),
})

export const ProductListSchema = z.object({
  items: z.array(ProductSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
})

export type ProductsQuery = z.infer<typeof ProductsQuerySchema>
export type PublicCategory = z.infer<typeof PublicCategorySchema>
export type ProductList = z.infer<typeof ProductListSchema>

// POST /api/events: la tienda avisa que se tocó "Confirmar pedido" (todos los productos del carrito) o
// "Consultar" (un producto). Tope de 50 productos: un carrito real no llega y el cuerpo queda chico.
export const EventSchema = z.object({
  type: z.enum(['order', 'inquiry']),
  productIds: z
    .array(z.string().min(1).max(64))
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, 'Producto repetido'),
})

export type StoreEvent = z.infer<typeof EventSchema>
