import { test, type Page } from './fixtures.ts'

// No verifica nada: saca las capturas de docs/GUIA-PANEL.md (identidad simulada y datos de ejemplo del seed local).
// Se corre a mano: GUIDE_SHOTS=1 npx playwright test guide-screenshots --project=escritorio
const snap = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `docs/img/guia/${name}.png` })
}

test('capturas de la guía', async ({ page }, info) => {
  test.skip(
    !process.env.GUIDE_SHOTS || info.project.name !== 'escritorio',
    'Solo a pedido',
  )
  await page.goto('/admin/resumen')
  await page.getByRole('heading', { name: 'Resumen' }).waitFor()
  await snap(page, '1-resumen')

  await page.goto('/admin/productos')
  await page.getByRole('table').waitFor()
  await snap(page, '2-productos')

  await page.goto('/admin/productos/nuevo')
  await page
    .getByLabel('Nombre', { exact: true })
    .fill('Tarjetas de cumpleaños')
  await page
    .getByLabel('Descripción corta')
    .fill('Tarjetas personalizadas con tu diseño.')
  await page.getByLabel('Precio en pesos').fill('15000')
  await page
    .getByLabel('Elegir fotos del producto')
    .setInputFiles('public/og-default.png')
  await page.getByLabel('Texto alternativo').first().waitFor()
  await page
    .getByLabel('Texto alternativo')
    .first()
    .fill('Tarjetas de cumpleaños impresas')
  await page.getByLabel('Nombre', { exact: true }).scrollIntoViewIfNeeded()
  await page.screenshot({
    path: 'docs/img/guia/3-producto-nuevo.png',
    fullPage: true,
  })

  await page.goto('/admin/categorias')
  await page.getByRole('table').waitFor()
  await snap(page, '4-categorias')

  await page.getByRole('button', { name: 'Nueva categoría' }).click()
  await page.getByRole('dialog').getByLabel('Nombre').fill('Día de la Madre')
  await snap(page, '5-categoria-nueva')

  await page.goto('/admin/configuracion')
  await page.getByLabel('Número de WhatsApp').waitFor()
  await snap(page, '6-configuracion')
})
