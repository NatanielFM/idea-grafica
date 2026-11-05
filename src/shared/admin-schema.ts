import { z } from 'zod'
import { ProductListSchema, ProductsQuerySchema } from './api-schema'
import {
  CategorySchema,
  priceFromRule,
  ProductFieldsSchema,
  ProductImageSchema,
  SlugSchema,
} from './catalog-schema'

// Contrato de /api/admin/*: el Worker valida lo que entra con estos esquemas y los formularios del panel
// usan los mismos (React Hook Form + zodResolver), para que las reglas estén en un solo lugar.

// Por el tope de 100 parámetros por consulta de D1: las imágenes y categorías de un producto se insertan
// en un solo INSERT cada una (6 valores por imagen, 2 por categoría).
export const MAX_PRODUCT_IMAGES = 12
export const MAX_PRODUCT_CATEGORIES = 40

/** Tope por archivo de POST /api/admin/uploads (la foto ya achicada en el navegador pesa mucho menos). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

/** Respuesta de POST /api/admin/uploads: se guarda tal cual como imagen del producto. */
export const UploadResultSchema = z.object({
  url: z.string().min(1),
  thumbUrl: z.string().min(1),
  r2Key: z.string().min(1),
})

const id = z.string().min(1)

export const CategoryInputSchema = z.object({
  name: z.string().trim().min(1, 'Poné un nombre').max(60),
  description: z.string().trim().max(300).optional(),
  isVisible: z.boolean().default(true),
})

export const AdminCategorySchema = CategorySchema.extend({
  /** Todos los productos de la categoría, también los ocultos. */
  productCount: z.number().int().nonnegative(),
})

export const ReorderSchema = z
  .array(z.object({ id, sortOrder: z.number().int() }))
  .min(1)
  .max(500)

// Una ruta de este sitio (/img/... de R2 o /placeholders/...): no se aceptan fotos de otros dominios.
const sitePath = z
  .string()
  .max(300)
  .regex(/^\/(?!\/)/, 'Tiene que ser una ruta del sitio')

/** En el panel, cada imagen trae también su miniatura y su clave de R2 (null si no está en R2). */
export const AdminImageSchema = ProductImageSchema.extend({
  url: sitePath,
  thumbUrl: sitePath.nullable().default(null),
  // Con esta clave se borra de R2 al sacar la foto: solo se aceptan las que crea /uploads.
  r2Key: z
    .string()
    .regex(/^products\/[0-9a-f-]{36}\.webp$/)
    .nullable()
    .default(null),
  alt: z.string().min(1).max(200),
})

export const AdminProductSchema = ProductFieldsSchema.extend({
  images: z.array(AdminImageSchema),
})

// Lo que manda el formulario de producto (POST y PUT). El id lo pone el servidor; el slug también, salvo que
// el formulario mande uno (el campo "link" editable): sin slug, al crear se arma con el nombre y al editar no cambia.
export const ProductInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Poné un nombre').max(120),
    slug: SlugSchema.optional(),
    shortDescription: z.string().trim().max(140).default(''),
    description: z.string().trim().max(5000).default(''),
    price: z.number().int().nonnegative().nullable().default(null),
    priceFrom: z.boolean().default(false),
    minQuantity: z.number().int().min(1).default(1),
    isFeatured: z.boolean().default(false),
    isVisible: z.boolean().default(true),
    sortOrder: z.number().int().default(0),
    categoryIds: z
      .array(id)
      .max(MAX_PRODUCT_CATEGORIES)
      .refine((ids) => new Set(ids).size === ids.length, 'Categoría repetida')
      .default([]),
    images: z.array(AdminImageSchema).max(MAX_PRODUCT_IMAGES).default([]),
  })
  .refine(priceFromRule.check, priceFromRule.params)

/** PATCH /api/admin/products/:id: cambios rápidos desde la lista. */
export const ProductPatchSchema = z
  .object({
    isVisible: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine((p) => p.isVisible !== undefined || p.isFeatured !== undefined, {
    message: 'Mandá isVisible o isFeatured',
  })

export const AdminProductsQuerySchema = ProductsQuerySchema.omit({
  category: true,
  featured: true,
}).extend({
  /** id de categoría (el panel las conoce por id). */
  category: id.optional(),
  uncategorized: z.literal('1').optional(),
  visibility: z.enum(['visible', 'hidden']).optional(),
})

export const AdminProductListSchema = ProductListSchema.extend({
  items: z.array(AdminProductSchema),
})

export type CategoryInput = z.infer<typeof CategoryInputSchema>
export type AdminCategory = z.infer<typeof AdminCategorySchema>
export type AdminImage = z.infer<typeof AdminImageSchema>
export type AdminProduct = z.infer<typeof AdminProductSchema>
export type ProductInput = z.infer<typeof ProductInputSchema>
export type AdminProductsQuery = z.infer<typeof AdminProductsQuerySchema>
export type AdminProductList = z.infer<typeof AdminProductListSchema>
export type UploadResult = z.infer<typeof UploadResultSchema>

/** GET /api/admin/stats: lo que se tocó en la tienda en los últimos 30 días (hora de Argentina). */
export const StatsSchema = z.object({
  from: z.string(),
  to: z.string(),
  orders: z.number().int().nonnegative(),
  inquiries: z.number().int().nonnegative(),
  /** Los 5 más consultados. name es null si el producto ya se borró. */
  topProducts: z.array(
    z.object({
      productId: z.string(),
      name: z.string().nullable(),
      inquiries: z.number().int().positive(),
      orders: z.number().int().nonnegative(),
    }),
  ),
})

export type Stats = z.infer<typeof StatsSchema>
