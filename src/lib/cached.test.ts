import { describe, expect, it, vi } from 'vitest'
import { cached } from './cached'

describe('cached', () => {
  it('llama a load una sola vez por clave y devuelve la misma promesa', async () => {
    const load = vi.fn(async () => 42)
    const first = cached('test:a', load)
    expect(cached('test:a', load)).toBe(first)
    expect(load).toHaveBeenCalledTimes(1)
    await expect(first).resolves.toBe(42)
  })

  it('separa las claves', () => {
    const load = vi.fn(async () => 1)
    cached('test:b', load)
    cached('test:c', load)
    expect(load).toHaveBeenCalledTimes(2)
  })
})
