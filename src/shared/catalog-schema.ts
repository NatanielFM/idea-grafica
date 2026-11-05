import { z } from 'zod'

// Esquemas del catálogo. Cada uno es una futura tabla de D1 (fase 3); los tipos salen de acá con z.infer.
const id = z.string().min(1)
const slug = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'Slug inválido: minúsculas, números y guiones',
  )
const sortOrder = z.number().int()

export const CategorySchema = z.object({
  id,
  name: z.string().min(1),
  slug,
  description: z.string().optional(),
  sortOrder,
  isVisible: z.boolean(),
})

export const ProductImageSchema = z.object({
  url: z.string().min(1),
  /** Versión de 600 px para las tarjetas; las fotos viejas pueden no tenerla. */
  thumbUrl: z.string().min(1).optional(),
  alt: z.string().min(1), // obligatorio: accesibilidad
  sortOrder,
})

// La regla de "Desde": la usan ProductSchema y el formulario del panel (admin-schema.ts).
export const priceFromRule = {
  check: (p: { price: number | null; priceFrom: boolean }) =>
    !(p.priceFrom && p.price === null),
  params: { message: 'priceFrom necesita un precio', path: ['priceFrom'] },
}

// Sin el refine, para poder extenderlo: Zod no deja extender un esquema que ya tiene refine.
export const ProductFieldsSchema = z.object({
  id,
  name: z.string().min(1),
  slug,
  shortDescription: z.string().max(140),
  description: z.string(),
  price: z.number().int().nonnegative().nullable(),
  priceFrom: z.boolean(),
  minQuantity: z.number().int().min(1).default(1),
  categoryIds: z.array(id),
  images: z.array(ProductImageSchema),
  isFeatured: z.boolean(),
  isVisible: z.boolean(),
  sortOrder,
})

export const ProductSchema = ProductFieldsSchema.refine(
  priceFromRule.check,
  priceFromRule.params,
)

export const MAX_MARQUEE_MESSAGES = 10

// Solo fotos subidas a nuestro R2 (/img/...): nunca una URL de otro sitio.
const r2ImageUrl = z.string().regex(/^\/img\/[\w/-]+\.webp$/)

/** Foto de la polaroid del hero. Sin foto, la polaroid muestra la bombita. */
export const HeroPhotoSchema = z.object({
  url: r2ImageUrl,
  thumbUrl: r2ImageUrl,
  alt: z.string().trim().min(1).max(140), // obligatorio: accesibilidad
})

// Los topes son los mismos que muestra el formulario de Configuración (SettingsPage) con sus mensajes.
export const SettingsSchema = z.object({
  businessName: z.string().min(1).max(60),
  tagline: z.string().max(100),
  whatsappNumber: z.string().regex(/^\d{8,15}$/, 'Solo dígitos, formato wa.me'),
  // Solo https: el link va al footer y al JSON-LD; un javascript: ahí sería un script.
  instagramUrl: z.url({ protocol: /^https$/ }),
  marqueeMessages: z.array(z.string().min(1).max(60)).max(MAX_MARQUEE_MESSAGES),
  heroTitle: z.string().min(1).max(80),
  heroSubtitle: z.string().max(200),
  // Opcional: sin la clave en la base, no hay foto (el seed nunca la pisa).
  heroPhoto: HeroPhotoSchema.optional(),
})

export const CatalogSchema = z
  .object({
    settings: SettingsSchema,
    categories: z.array(CategorySchema),
    products: z.array(ProductSchema),
  })
  // Lo que en la base van a ser claves únicas y foráneas.
  .superRefine((catalog, ctx) => {
    const categoryIds = new Set(catalog.categories.map((c) => c.id))
    catalog.products.forEach((p, i) =>
      p.categoryIds.forEach((cid) => {
        if (!categoryIds.has(cid))
          ctx.addIssue({
            code: 'custom',
            message: `Categoría inexistente: ${cid}`,
            path: ['products', i, 'categoryIds'],
          })
      }),
    )
    for (const [key, list] of [
      ['categories', catalog.categories],
      ['products', catalog.products],
    ] as const) {
      for (const field of ['id', 'slug'] as const) {
        const values = list.map((item) => item[field])
        if (new Set(values).size !== values.length)
          ctx.addIssue({
            code: 'custom',
            message: `${field} repetido en ${key}`,
            path: [key],
          })
      }
    }
  })

export { slug as SlugSchema }

export type Category = z.infer<typeof CategorySchema>
export type ProductImage = z.infer<typeof ProductImageSchema>
export type Product = z.infer<typeof ProductSchema>
export type Settings = z.infer<typeof SettingsSchema>
export type HeroPhoto = z.infer<typeof HeroPhotoSchema>
export type Catalog = z.infer<typeof CatalogSchema>
