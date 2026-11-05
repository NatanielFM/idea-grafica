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

// shortcut: "stemming" casero (saca la s del plural y la vocal final) para que "tarjeta" encuentre "tarjetón";
// si trae falsos positivos, pasar a búsqueda full-text (FTS5) en D1.
export const stem = (word: string) =>
  word.length > 3 ? word.replace(/s$/, '').replace(/[aeo]$/, '') : word

/** Palabras de una búsqueda, ya normalizadas y con stem: cada una tiene que estar en search_text. */
export const searchWords = (query: string) =>
  normalize(query).split(/\s+/).filter(Boolean).map(stem)
