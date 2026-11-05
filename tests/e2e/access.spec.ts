import { expect, test, type APIResponse } from '@playwright/test'

// Seguridad del panel contra la versión publicada y sin identidad: Cloudflare Access tiene que mandar al login
// (o el Worker responder 401) en /admin y en cada ruta de /api/admin. En local no aplica: access.dev simula una
// sesión. Correr con: BASE_URL=https://... npx playwright test access --project=escritorio --no-deps
const accessLogin =
  /^https:\/\/[\w-]+\.cloudflareaccess\.com\/cdn-cgi\/access\/login\//
const uuid = '00000000-0000-4000-8000-000000000000'

// Las de worker/README.md. Si se agrega una y se olvida acá, igual la cubren Access (todo el prefijo /api/admin)
// y worker/routes/admin.test.ts (recorre las rutas registradas).
const routes: [string, string][] = [
  ['GET', '/api/admin/me'],
  ['GET', '/api/admin/categories'],
  ['POST', '/api/admin/categories'],
  ['PUT', `/api/admin/categories/${uuid}`],
  ['DELETE', `/api/admin/categories/${uuid}`],
  ['PATCH', '/api/admin/categories/reorder'],
  ['GET', '/api/admin/products'],
  ['GET', `/api/admin/products/${uuid}`],
  ['POST', '/api/admin/products'],
  ['PUT', `/api/admin/products/${uuid}`],
  ['DELETE', `/api/admin/products/${uuid}`],
  ['POST', `/api/admin/products/${uuid}/duplicate`],
  ['PATCH', `/api/admin/products/${uuid}`],
  ['GET', '/api/admin/settings'],
  ['PUT', '/api/admin/settings'],
  ['POST', '/api/admin/uploads'],
  // Variantes que no deberían esquivar la regla de Access.
  ['GET', '/api/admin'],
  ['GET', '/api/admin/no-existe'],
  ['GET', '/api/admin/me/'],
  ['GET', '/API/admin/me'],
  ['GET', '/api//admin/me'],
  ['GET', '/api/%61dmin/me'],
]

const blocked = (res: APIResponse) =>
  res.status() === 401 ||
  (res.status() >= 300 &&
    res.status() < 400 &&
    accessLogin.test(res.headers().location ?? ''))

test.beforeEach(({ baseURL }) => {
  test.skip(
    /\/\/(localhost|127\.0\.0\.1)\b/.test(baseURL ?? ''),
    'Solo contra la versión publicada',
  )
  test.skip(test.info().project.name !== 'escritorio', 'No depende del ancho')
})

test('cada ruta de /api/admin responde 401 o redirige al login de Access', async ({
  request,
}) => {
  for (const [method, path] of routes) {
    const res = await request.fetch(path, {
      method,
      maxRedirects: 0,
      ...(method === 'GET' || method === 'DELETE' ? {} : { data: {} }),
    })
    expect(blocked(res), `${method} ${path} → ${res.status()}`).toBe(true)
  }
})

test('/admin en el navegador pide iniciar sesión en Access', async ({
  page,
}) => {
  for (const path of ['/admin', '/admin/productos', '/admin/configuracion']) {
    await page.goto(path)
    await expect(page, path).toHaveURL(accessLogin)
  }
})
