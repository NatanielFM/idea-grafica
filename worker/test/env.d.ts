import type { D1Migration } from 'cloudflare:test'

// Binding que solo existe en los tests (lo define vitest.config.ts).
declare global {
  namespace Cloudflare {
    interface Env {
      TEST_MIGRATIONS: D1Migration[]
    }
  }
}
