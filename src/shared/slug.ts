import { normalize } from './search-text'

// "Tarjetón 15 AÑOS!" -> "tarjeton-15-anos": sin tildes, minúsculas y guiones (lo que acepta SlugSchema).
export const slugify = (text: string) =>
  normalize(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Primer slug libre entre base, base-2, base-3... */
export function uniqueSlug(base: string, taken: Iterable<string>) {
  const used = new Set(taken)
  if (!used.has(base)) return base
  let n = 2
  while (used.has(`${base}-${n}`)) n++
  return `${base}-${n}`
}
