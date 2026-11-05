import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CatalogSchema } from '../src/shared/catalog-schema.ts'
import { sqlValue } from './seed.ts'

describe('sqlValue', () => {
  it('escapa comillas y convierte null y booleanos al formato de SQLite', () => {
    expect(sqlValue("Día d'la Madre")).toBe("'Día d''la Madre'")
    expect(sqlValue(null)).toBe('NULL')
    expect(sqlValue(undefined)).toBe('NULL')
    expect(sqlValue(true)).toBe('1')
    expect(sqlValue(false)).toBe('0')
    expect(sqlValue(12000)).toBe('12000')
  })
})

describe('catalog.json (fuente del seed)', () => {
  it('cumple CatalogSchema y las reglas de negocio de los datos de ejemplo', () => {
    const raw = JSON.parse(
      readFileSync(
        new URL('../src/data/catalog.json', import.meta.url),
        'utf8',
      ),
    )
    const catalog = CatalogSchema.parse(raw) // falla si hay categorías inexistentes, slugs repetidos, etc.
    expect(catalog.products.filter((p) => p.isVisible)).toHaveLength(15)
  })
})
