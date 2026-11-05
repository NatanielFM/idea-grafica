import { env } from 'cloudflare:workers'
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import app from '../index'

// Par de claves propio que hace de "Cloudflare Access": el fetch a /cdn-cgi/access/certs devuelve su clave pública.
const access = await generateKeyPair('RS256')
const attacker = await generateKeyPair('RS256')
const certsUrl = `${env.TEAM_DOMAIN}/cdn-cgi/access/certs`

beforeAll(async () => {
  const jwk = {
    ...(await exportJWK(access.publicKey)),
    kid: 'k1',
    alg: 'RS256',
  }
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (String(input) === certsUrl) return Response.json({ keys: [jwk] })
    throw new Error(`fetch inesperado: ${String(input)}`)
  })
})

const sign = ({
  key = access.privateKey,
  aud = env.ACCESS_AUD as string,
  iss = env.TEAM_DOMAIN as string,
  exp = '5m' as string | number,
}: {
  key?: CryptoKey
  aud?: string
  iss?: string
  exp?: string | number
} = {}) =>
  new SignJWT({ email: 'duena@example.com' })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setIssuer(iss)
    .setAudience(aud)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(key)

type Options = {
  method?: string
  token?: string
  // Simula ctx.access: lo que pone el runtime de Cloudflare (o access.dev en local).
  ctxAccess?: { aud: string; email?: string }
}

const call = (
  path: string,
  { method = 'GET', token, ctxAccess }: Options = {},
) => {
  const ctx = {
    waitUntil: () => {},
    passThroughOnException: () => {},
    props: {},
    access: ctxAccess && {
      aud: ctxAccess.aud,
      getIdentity: async () => ctxAccess.email && { email: ctxAccess.email },
    },
  }
  return app.request(
    path,
    {
      method,
      headers: token ? { 'Cf-Access-Jwt-Assertion': token } : {},
    },
    env,
    ctx,
  )
}

const expect401 = async (res: Response) => {
  expect(res.status).toBe(401)
  expect(await res.json()).toMatchObject({ error: { code: 'unauthorized' } })
}

describe('GET /api/admin/me', () => {
  it('sin identidad: 401', async () => {
    await expect401(await call('/api/admin/me'))
  })

  it.each([
    ['basura', async () => 'no-es-un-jwt'],
    ['firmado con otra clave', () => sign({ key: attacker.privateKey })],
    ['de otra aplicación de Access', () => sign({ aud: 'otra-app' })],
    [
      'de otro team domain',
      () => sign({ iss: 'https://otro.cloudflareaccess.com' }),
    ],
    ['vencido', () => sign({ exp: Math.floor(Date.now() / 1000) - 60 })],
  ])('token inválido (%s): 401', async (_, token) => {
    await expect401(await call('/api/admin/me', { token: await token() }))
  })

  it('JWT válido de Access: 200 con el email', async () => {
    const res = await call('/api/admin/me', { token: await sign() })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ email: 'duena@example.com' })
  })

  it('ctx.access con el AUD de la aplicación (como access.dev en local): 200', async () => {
    const res = await call('/api/admin/me', {
      ctxAccess: { aud: env.ACCESS_AUD, email: 'admin@dev.local' },
    })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ email: 'admin@dev.local' })
  })

  it('ctx.access de otra aplicación o sin email: 401', async () => {
    await expect401(
      await call('/api/admin/me', {
        ctxAccess: { aud: 'otra-app', email: 'a@b.c' },
      }),
    )
    await expect401(
      await call('/api/admin/me', { ctxAccess: { aud: env.ACCESS_AUD } }),
    )
  })
})

describe('protección de /api/admin', () => {
  it('todas las rutas registradas bajo /api/admin piden identidad', async () => {
    const routes = app.routes.filter((r) => r.path.startsWith('/api/admin'))
    expect(routes.some((r) => r.path === '/api/admin/me')).toBe(true)
    for (const { method, path } of routes) {
      const res = await call(path.replace(/:\w+/g, 'x').replace('*', 'x'), {
        method: method === 'ALL' ? 'GET' : method,
      })
      expect(res.status, `${method} ${path}`).toBe(401)
    }
  })

  it('una ruta inexistente de /api/admin también da 401 sin identidad (no revela qué existe)', async () => {
    await expect401(await call('/api/admin/no-existe'))
  })
})
