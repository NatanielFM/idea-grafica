import { defineConfig } from 'drizzle-kit'

// drizzle-kit solo genera los .sql comparando el esquema con las migraciones anteriores; los aplica wrangler.
export default defineConfig({
  dialect: 'sqlite',
  schema: './worker/db/schema.ts',
  out: './worker/db/migrations',
})
