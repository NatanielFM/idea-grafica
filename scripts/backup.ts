import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

// npm run db:backup: exporta la D1 de producción entera (tablas + datos) a backups/idea-grafica-AAAA-MM-DD_HHMM.sql.
// La carpeta backups/ está en .gitignore: los datos del negocio no van a git. Las fotos viven en R2 y no entran acá.
// sv-SE da la fecha local con formato ISO ("2026-11-05 02:43:12"), igual en Windows y en Linux.
const stamp = new Date()
  .toLocaleString('sv-SE')
  .slice(0, 16)
  .replace(' ', '_')
  .replace(':', '')
const file = `backups/idea-grafica-${stamp}.sql`

mkdirSync('backups', { recursive: true })
execSync(`npx wrangler d1 export idea-grafica-db --remote --output ${file}`, {
  stdio: 'inherit',
})
console.log(`Respaldo guardado en ${file}`)
