import catalogJson from '../data/catalog.json'
import {
  CatalogSchema,
  type Category,
  type Product,
  type Settings,
} from '../shared/catalog-schema'

// Única puerta de acceso a los datos del catálogo. En la fase 3 solo cambia de dónde salen (D1 vía /api),
// la firma de las funciones queda igual.

export type ProductFilters = {
  categorySlug?: string
  search?: string
  featured?: boolean
}

const bySortOrder = <T extends { sortOrder: number }>(a: T, b: T) =>
  a.sortOrder - b.sortOrder

// Minúsculas y sin tildes: "TARJETÓN" -> "tarjeton".
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

// shortcut: "stemming" casero (saca la s del plural y la vocal final) para que "tarjeta" encuentre "tarjetón";
// si la búsqueda trae falsos positivos, pasar a búsqueda full-text en D1 (fase 3).
const stem = (word: string) =>
  word.length > 3 ? word.replace(/s$/, '').replace(/[aeo]$/, '') : word

function matchesSearch(product: Product, search: string): boolean {
  const haystack = normalize(`${product.name} ${product.shortDescription}`)
  return normalize(search)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(stem(word)))
}

export function createCatalog(raw: unknown) {
  const data = CatalogSchema.parse(raw) // si el JSON está mal, falla al cargar y no en medio de una pantalla

  const visibleProducts = data.products
    .filter((p) => p.isVisible)
    .map((p) => ({ ...p, images: [...p.images].sort(bySortOrder) }))
    .sort(bySortOrder)

  const visibleCategories = data.categories
    .filter(
      (c) =>
        c.isVisible &&
        visibleProducts.some((p) => p.categoryIds.includes(c.id)),
    )
    .sort(bySortOrder)

  return {
    async getSettings(): Promise<Settings> {
      return data.settings
    },

    async getCategories(): Promise<Category[]> {
      return visibleCategories
    },

    async getProducts({
      categorySlug,
      search,
      featured,
    }: ProductFilters = {}): Promise<Product[]> {
      let result = visibleProducts
      if (categorySlug !== undefined) {
        const category = visibleCategories.find((c) => c.slug === categorySlug)
        if (!category) return []
        result = result.filter((p) => p.categoryIds.includes(category.id))
      }
      if (featured) result = result.filter((p) => p.isFeatured)
      if (search?.trim())
        result = result.filter((p) => matchesSearch(p, search))
      return result
    },

    async getProductBySlug(slug: string): Promise<Product | null> {
      return visibleProducts.find((p) => p.slug === slug) ?? null
    },

    // Productos visibles que comparten al menos una categoría, sin el propio producto.
    async getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
      return visibleProducts
        .filter(
          (p) =>
            p.id !== product.id &&
            p.categoryIds.some((id) => product.categoryIds.includes(id)),
        )
        .slice(0, limit)
    },
  }
}

export const {
  getSettings,
  getCategories,
  getProducts,
  getProductBySlug,
  getRelatedProducts,
} = createCatalog(catalogJson)
