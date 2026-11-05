import { test, type Page } from '@playwright/test'

// No verifica nada: deja capturas del panel a 360, 768 y 1280 px en test-results/admin-screens para mirarlas a ojo.
// Solo lee (no cambia datos), por eso corre en los proyectos de siempre y no en "admin".
async function snap(page: Page, project: string, name: string) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: `test-results/admin-screens/${project}-${name}.png`,
    fullPage: true,
  })
}

const firstProductId = async (page: Page) =>
  (await (await page.request.get('/api/admin/products?limit=1')).json())
    .items[0].id as string

test('capturas de listas', async ({ page }, info) => {
  const project = info.project.name
  await page.goto('/admin/productos')
  await page.getByRole('table').waitFor()
  await snap(page, project, 'productos')

  await page.goto('/admin/categorias')
  await page.getByRole('table').waitFor()
  await snap(page, project, 'categorias')

  await page.getByRole('button', { name: 'Nueva categoría' }).click()
  await page.getByRole('dialog').getByLabel('Nombre').fill('Día de la Madre')
  await snap(page, project, 'categoria-panel')
  await page.keyboard.press('Escape')
  await page
    .getByRole('button', { name: /^Eliminar / })
    .first()
    .click()
  await snap(page, project, 'categoria-confirmar')
})

test('capturas del formulario de producto', async ({ page }, info) => {
  const project = info.project.name
  await page.goto('/admin/productos/nuevo')
  await page
    .getByLabel('Nombre', { exact: true })
    .fill('Tarjetas de cumpleaños')
  await page.getByRole('button', { name: 'Guardar' }).click() // muestra los errores
  await snap(page, project, 'producto-nuevo')

  await page.goto(`/admin/productos/${await firstProductId(page)}`)
  await page.getByLabel('Nombre', { exact: true }).waitFor()
  await snap(page, project, 'producto-editar')
})

test('captura de configuración', async ({ page }, info) => {
  await page.goto('/admin/configuracion')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await snap(page, info.project.name, 'configuracion')
})
