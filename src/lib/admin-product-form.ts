import { z } from 'zod'
import {
  MAX_PRODUCT_CATEGORIES,
  MAX_PRODUCT_IMAGES,
  type AdminProduct,
  type ProductInput,
} from '../shared/admin-schema'
import type { Product } from '../shared/catalog-schema'

// Formulario de producto del panel. Los campos numéricos son texto (así se escribe en un input) y acá se
// convierten al ProductInput que valida el Worker. Los mensajes son los que lee la dueña, al lado de cada campo.

export const SHORT_DESCRIPTION_MAX = 140

export const PRICE_MODES = ['fixed', 'from', 'consult'] as const
export type PriceMode = (typeof PRICE_MODES)[number]

const digits = /^\d+$/

export const ProductFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Poné un nombre para el producto')
      .max(120, 'El nombre es muy largo (máximo 120 caracteres)'),
    slug: z
      .string()
      .trim()
      .min(1, 'El link no puede quedar vacío')
      .regex(
        /^[a-z0-9]+(-[a-z0-9]+)*$/,
        'Usá minúsculas, números y guiones, por ejemplo: tarjeta-de-boda',
      ),
    shortDescription: z
      .string()
      .max(
        SHORT_DESCRIPTION_MAX,
        `Es muy larga: el máximo es ${SHORT_DESCRIPTION_MAX} caracteres`,
      ),
    description: z
      .string()
      .max(5000, 'La descripción es muy larga (máximo 5000 caracteres)'),
    priceMode: z.enum(PRICE_MODES),
    price: z.string().trim(),
    minQuantity: z
      .string()
      .trim()
      .regex(digits, 'Poné un número entero, por ejemplo 1')
      .refine((v) => Number(v) >= 1, 'La cantidad mínima es 1 o más'),
    categoryIds: z
      .array(z.string())
      .max(MAX_PRODUCT_CATEGORIES, 'Elegiste demasiadas categorías'),
    images: z
      .array(
        z.object({
          url: z.string().min(1),
          thumbUrl: z.string().nullable(),
          r2Key: z.string().nullable(),
          alt: z
            .string()
            .trim()
            .min(
              1,
              'Describí la foto en pocas palabras (sirve para quien no la ve)',
            )
            .max(200, 'Es muy largo: máximo 200 caracteres'),
          sortOrder: z.number(),
        }),
      )
      .max(MAX_PRODUCT_IMAGES, `Podés subir hasta ${MAX_PRODUCT_IMAGES} fotos`),
    isVisible: z.boolean(),
    isFeatured: z.boolean(),
  })
  .check((ctx) => {
    const { priceMode, price } = ctx.value
    if (priceMode !== 'consult' && !digits.test(price))
      ctx.issues.push({
        code: 'custom',
        input: price,
        path: ['price'],
        message:
          'Poné el precio en pesos, solo números (sin puntos ni centavos)',
      })
  })

export type ProductFormValues = z.infer<typeof ProductFormSchema>

export const emptyProductForm: ProductFormValues = {
  name: '',
  slug: '',
  shortDescription: '',
  description: '',
  priceMode: 'fixed',
  price: '',
  minQuantity: '1',
  categoryIds: [],
  images: [],
  isVisible: true,
  isFeatured: false,
}

export function productToForm(p: AdminProduct): ProductFormValues {
  return {
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    priceMode: p.price === null ? 'consult' : p.priceFrom ? 'from' : 'fixed',
    price: p.price === null ? '' : String(p.price),
    minQuantity: String(p.minQuantity),
    categoryIds: p.categoryIds,
    images: [...p.images].sort((a, b) => a.sortOrder - b.sortOrder),
    isVisible: p.isVisible,
    isFeatured: p.isFeatured,
  }
}

/** Lo que se manda al Worker. "Sin precio" borra el precio y "Desde" solo vale con precio. */
export function formToInput(v: ProductFormValues): ProductInput {
  const hasPrice = v.priceMode !== 'consult'
  return {
    name: v.name.trim(),
    slug: v.slug.trim(),
    shortDescription: v.shortDescription.trim(),
    description: v.description.trim(),
    price: hasPrice ? Number(v.price) : null,
    priceFrom: v.priceMode === 'from',
    minQuantity: Number(v.minQuantity),
    categoryIds: v.categoryIds,
    // La primera foto es la principal: el orden de la lista es el orden en la tienda.
    images: v.images.map((image, i) => ({
      ...image,
      alt: image.alt.trim(),
      sortOrder: i + 1,
    })),
    isVisible: v.isVisible,
    isFeatured: v.isFeatured,
    sortOrder: 0,
  }
}

/** El producto tal como lo mostraría la tienda, para la vista previa en vivo (con lo que haya escrito hasta ahora). */
export function formToPreview(v: ProductFormValues): Product {
  const price =
    v.priceMode !== 'consult' && digits.test(v.price) ? Number(v.price) : null
  return {
    id: 'preview',
    name: v.name.trim() || 'Nombre del producto',
    slug: v.slug || 'producto',
    shortDescription: v.shortDescription,
    description: v.description,
    price,
    priceFrom: v.priceMode === 'from' && price !== null,
    minQuantity: digits.test(v.minQuantity)
      ? Math.max(1, Number(v.minQuantity))
      : 1,
    categoryIds: v.categoryIds,
    images: v.images.map(({ url, thumbUrl, alt }, i) => ({
      url,
      ...(thumbUrl ? { thumbUrl } : {}),
      alt: alt || 'Foto del producto',
      sortOrder: i + 1,
    })),
    isFeatured: v.isFeatured,
    isVisible: v.isVisible,
    sortOrder: 0,
  }
}
