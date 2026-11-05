import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import catalog from '../src/data/catalog.json' with { type: 'json' }

// node scripts/brand-assets.ts: genera los PNG de la marca a partir de DESIGN.md con el Chromium de Playwright
// (ya instalado para los tests), sin agregar dependencias. Se corre a mano cuando cambian el nombre o el lema.
//   public/og-default.png        1200 × 630, la imagen para compartir del inicio y de las páginas sin foto
//   public/icons/icon-192.png    ícono del manifest
//   public/icons/icon-512.png    ícono del manifest (también "maskable": la bombita queda dentro de la zona segura)
//   public/icons/apple-touch-icon.png  180 × 180, para "Agregar a inicio" en iPhone
// El texto sale de settings en src/data/catalog.json (lo mismo que siembra la base), no del código.
const { businessName, tagline } = catalog.settings

const font = (pkg: string, file: string, family: string, weight: number) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(
    `node_modules/@fontsource/${pkg}/files/${file}`,
  ).toString('base64')}) format('woff2')}`

const fonts = [
  font(
    'kaushan-script',
    'kaushan-script-latin-400-normal.woff2',
    'Kaushan Script',
    400,
  ),
  font('caveat', 'caveat-latin-700-normal.woff2', 'Caveat', 700),
].join('')

// Tokens de DESIGN.md.
const tinta = '#1A1A1A'
const amarillo = '#FFD43B'
const postit = '#FFE680'
const papel = '#FBF7EF'

const bombita = (size: number, stroke = 2.5) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="${tinta}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path fill="${amarillo}" d="M18.5 32.5A11 11 0 1 1 29.5 32.5L29 36H19Z"/><path d="M19.5 40h9M21.5 44h5M24 2.5v4M9.5 8.5l2.8 2.8M38.5 8.5l-2.8 2.8M3.5 22h4M40.5 22h4"/></svg>`

// Resaltador sobre la última palabra del lema, como en el Hero.
const words = tagline.split(' ')
const last = words.pop()
const highlighted = `${words.join(' ')} <span style="position:relative;display:inline-block;isolation:isolate"><svg viewBox="0 0 100 20" preserveAspectRatio="none" style="position:absolute;z-index:-1;left:-8%;width:116%;top:35%;height:55%;rotate:-1.5deg;fill:${amarillo}"><path d="M1 7 C8 2 22 5 40 3 S78 1 99 4 L98 12 C99 16 92 18 70 17 S28 19 8 17 C2 15 3 11 1 7 Z"/></svg>${last}</span>`

// Tres garabatos en las esquinas (máximo 3 por bloque): rayitos, corazón y subrayado ondulado.
const og = `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}
  body{margin:0;width:1200px;height:630px;background:${papel};position:relative;overflow:hidden;color:${tinta}}
  .abs{position:absolute}
</style></head><body>
  <svg class="abs" style="left:56px;top:40px;rotate:-14deg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${tinta}" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v6M3.5 8.5l5 3.5M20.5 8.5l-5 3.5"/></svg>
  <svg class="abs" style="right:70px;top:52px;rotate:12deg" width="84" height="84" viewBox="0 0 24 24" fill="${amarillo}" stroke="${tinta}" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>
  <svg class="abs" style="left:70px;bottom:60px;rotate:-4deg" width="300" height="30" viewBox="0 0 120 12" fill="none" stroke="${tinta}" stroke-width="2.5" stroke-linecap="round"><path d="M3 7c8-8 14 6 22-1s14 6 22-1 14 6 22-1 14 6 22-1 14 4 24-1"/></svg>
  <div class="abs" style="left:90px;top:150px">${bombita(280, 2.2)}</div>
  <div class="abs" style="left:420px;top:150px;width:720px">
    <div style="font:400 124px/1.05 'Kaushan Script'">${businessName}</div>
    <div style="font:400 64px/1.15 'Kaushan Script';margin-top:28px">${highlighted}</div>
  </div>
  <div class="abs" style="right:84px;bottom:56px;width:330px;padding:20px 22px;background:${postit};border-radius:4px;box-shadow:3px 3px 0 rgba(26,26,26,.15);rotate:3deg;font:700 34px/1.15 'Caveat';text-align:center">Ideas + Diseño + Impresión = Grandes proyectos ♡</div>
</body></html>`

const icon = (size: number) =>
  `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:${papel};display:grid;place-items:center">${bombita(Math.round(size * 0.62))}</body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
mkdirSync('public/icons', { recursive: true })
const shoot = async (
  html: string,
  width: number,
  height: number,
  path: string,
) => {
  await page.setViewportSize({ width, height })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path })
  console.log(`Listo: ${path}`)
}
await shoot(og, 1200, 630, 'public/og-default.png')
await shoot(icon(192), 192, 192, 'public/icons/icon-192.png')
await shoot(icon(512), 512, 512, 'public/icons/icon-512.png')
await shoot(icon(180), 180, 180, 'public/icons/apple-touch-icon.png')
await browser.close()
