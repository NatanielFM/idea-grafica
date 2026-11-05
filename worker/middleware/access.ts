import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import { createRemoteJWKSet, errors, jwtVerify } from 'jose'
import { ApiError } from './errors'

export type AdminEnv = { Bindings: Env; Variables: { adminEmail: string } }

// Claves públicas del team domain: se bajan una vez por isolate; jose las cachea y las vuelve a pedir si rotan.
let jwks: ReturnType<typeof createRemoteJWKSet> | undefined

async function verifiedEmail(c: Context<AdminEnv>) {
  const { TEAM_DOMAIN, ACCESS_AUD } = c.env
  // ctx.access lo pone el runtime de Cloudflare, nunca el cliente: en local viene de access.dev (wrangler.jsonc).
  // En producción puede no venir (con Static Assets el router no lo pasa) y queda el JWT.
  const access = (c.executionCtx as ExecutionContext).access
  if (access) {
    // Se exige el AUD de esta aplicación: pasar por otra app de Access (con otra política) no alcanza.
    if (access.aud !== ACCESS_AUD) return undefined
    return (await access.getIdentity())?.email
  }
  const token = c.req.header('Cf-Access-Jwt-Assertion')
  if (!token) return undefined
  jwks ??= createRemoteJWKSet(new URL('/cdn-cgi/access/certs', TEAM_DOMAIN))
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: TEAM_DOMAIN,
      audience: ACCESS_AUD,
      algorithms: ['RS256'],
    })
    return typeof payload.email === 'string' ? payload.email : undefined
  } catch (err) {
    // Firma, emisor, audiencia o vencimiento inválidos: no hay identidad. Otro error (red, bug) sube como 500.
    if (err instanceof errors.JOSEError) return undefined
    throw err
  }
}

// Como un filtro de Spring Security: corre antes de cada ruta de /api/admin y corta con 401 si no hay identidad.
export const requireAdmin = createMiddleware<AdminEnv>(async (c, next) => {
  const email = await verifiedEmail(c)
  if (!email)
    throw new ApiError(401, 'unauthorized', 'Necesitás iniciar sesión')
  c.set('adminEmail', email)
  await next()
})
