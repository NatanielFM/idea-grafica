import { env, exports } from 'cloudflare:workers'
import { beforeEach, describe, expect, it } from 'vitest'
import { SettingsSchema } from '../../src/shared/catalog-schema'
import { asAdmin, expectInvalidBody } from '../test/admin'
import { seedTestData } from '../test/seed'

beforeEach(() => seedTestData(env.DB))

const current = async () => {
  const res = await asAdmin('/api/admin/settings')
  expect(res.status).toBe(200)
  return SettingsSchema.parse(await res.json())
}

describe('/api/admin/settings', () => {
  it('GET devuelve los settings', async () => {
    expect((await current()).marqueeMessages).toEqual(['Aviso 1', 'Aviso 2'])
  })

  it('PUT los guarda y la tienda ve los nuevos', async () => {
    const next = {
      ...(await current()),
      heroTitle: 'Nuevo título',
      marqueeMessages: ['Envíos a todo el país'],
    }
    const res = await asAdmin('/api/admin/settings', 'PUT', next)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(next)
    const store = await exports.default.fetch('http://localhost/api/settings')
    expect(await store.json()).toEqual(next)
  })

  it('foto de la polaroid: se guarda, al cambiarla o quitarla se borra la anterior de R2', async () => {
    const photo = (name: string) => ({
      url: `/img/products/${name}.webp`,
      thumbUrl: `/img/products/${name}-thumb.webp`,
      alt: 'Mesa con tarjetas',
    })
    const keys = (name: string) => [
      `products/${name}.webp`,
      `products/${name}-thumb.webp`,
    ]
    const inR2 = async (key: string) => (await env.IMAGES.head(key)) !== null
    for (const key of [...keys('a'), ...keys('b')])
      await env.IMAGES.put(key, 'x')
    const base = await current()
    expect(base.heroPhoto).toBeUndefined()

    const put = (heroPhoto?: ReturnType<typeof photo>) =>
      asAdmin('/api/admin/settings', 'PUT', { ...base, heroPhoto })
    expect((await put(photo('a'))).status).toBe(200)
    expect((await current()).heroPhoto).toEqual(photo('a'))

    expect((await put(photo('b'))).status).toBe(200)
    expect(await Promise.all(keys('a').map(inR2))).toEqual([false, false])
    expect(await Promise.all(keys('b').map(inR2))).toEqual([true, true])

    expect((await put()).status).toBe(200)
    expect((await current()).heroPhoto).toBeUndefined()
    expect(await Promise.all(keys('b').map(inR2))).toEqual([false, false])
  })

  it.each([
    [
      'foto de otro sitio',
      {
        heroPhoto: {
          url: 'https://otro.sitio/foto.webp',
          thumbUrl: '/img/products/a-thumb.webp',
          alt: 'Foto',
        },
      },
    ],
    [
      'foto sin texto alternativo',
      {
        heroPhoto: {
          url: '/img/products/a.webp',
          thumbUrl: '/img/products/a-thumb.webp',
          alt: ' ',
        },
      },
    ],
    ['WhatsApp con letras', { whatsappNumber: '+54 376' }],
    ['Instagram que no es URL', { instagramUrl: 'ideagrafica' }],
    ['Instagram con javascript:', { instagramUrl: 'javascript:alert(1)' }],
    ['sin título', { heroTitle: '' }],
    ['más de 10 mensajes', { marqueeMessages: Array(11).fill('Hola') }],
  ])('%s: 400', async (_, change) => {
    const res = await asAdmin('/api/admin/settings', 'PUT', {
      ...(await current()),
      ...change,
    })
    await expectInvalidBody(res)
  })
})
