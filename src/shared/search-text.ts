// Minúsculas y sin tildes: "TARJETÓN" -> "tarjeton". Lo usan la búsqueda del frontend y search_text en D1.
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

// Lo que se guarda en products.search_text, para buscar con LIKE sin depender de tildes ni mayúsculas.
export const toSearchText = (product: {
  name: string
  shortDescription: string
  description: string
}) =>
  normalize(
    `${product.name} ${product.shortDescription} ${product.description}`,
  ).replace(/\s+/g, ' ')
