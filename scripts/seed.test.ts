import { describe, expect, it } from 'vitest'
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
