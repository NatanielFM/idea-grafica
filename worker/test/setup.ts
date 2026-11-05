import { applyD1Migrations } from 'cloudflare:test'
import { env } from 'cloudflare:workers'

// Antes de cada archivo de tests: crea las tablas en la D1 local de prueba (vacía).
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
