import { test } from './fixtures.ts'

// No verifica nada: saca las capturas del README (docs/img) de lo que haya en BASE_URL (producción).
// Se corre a mano: SHOTS=1 BASE_URL=https://... npx playwright test portfolio-screenshots --project=celular --project=escritorio
test('capturas del README', async ({ page, request }, info) => {
  test.skip(
    !process.env.SHOTS || info.project.name === 'tablet',
    'Solo a pedido',
  )
  const device = info.project.name
  const snap = async (name: string) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `docs/img/${name}-${device}.png` })
  }
  const categories = await (await request.get('/api/categories')).json()
  const products = await (await request.get('/api/products?limit=1')).json()

  await page.goto('/')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await snap('home')

  await page.goto(`/categoria/${categories[1].slug}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await snap('catalogo')

  await page.goto(`/producto/${products.items[0].slug}`)
  await page.getByRole('heading', { level: 1 }).waitFor()
  await snap('producto')

  await page.goto('/')
  await page
    .getByRole('button', { name: /^Agregar .* al carrito$/ })
    .first()
    .click()
  await page
    .getByTestId('toast')
    .getByRole('button', { name: 'Ver carrito' })
    .click()
  await page.getByRole('dialog', { name: 'Tu pedido' }).waitFor()
  await page.waitForTimeout(600) // termina la animación del panel
  await snap('carrito')
})
