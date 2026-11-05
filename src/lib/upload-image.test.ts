import { describe, expect, it } from 'vitest'
import { fitWithin } from './upload-image'

// El resto (canvas, WebP, subida) se prueba en un navegador real: tests/e2e/admin-images.spec.ts.
describe('fitWithin', () => {
  it.each([
    [4000, 3000, 1600, { width: 1600, height: 1200 }], // horizontal
    [3000, 4000, 1600, { width: 1200, height: 1600 }], // vertical
    [4000, 3000, 600, { width: 600, height: 450 }],
    [800, 600, 1600, { width: 800, height: 600 }], // chica: no se agranda
    [10000, 10, 600, { width: 600, height: 1 }], // nunca 0 px
  ])('%ix%i en %i px -> %o', (w, h, max, expected) => {
    expect(fitWithin(w, h, max)).toEqual(expected)
  })
})
