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

  it.each([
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
