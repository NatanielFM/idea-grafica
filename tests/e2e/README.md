# tests/e2e

Tests end-to-end de Playwright: recorren los flujos importantes en un navegador real.

- Todos los specs importan `test` y `expect` de `fixtures.ts` (no de `@playwright/test`): ahí están `expectAccessible(page)`, que revisa la página con axe (WCAG 2.2 A y AA), y la red lenta.
- `npx playwright test` levanta `npm run dev` y corre todo, panel incluido (identidad simulada de Access).
- Contra la versión publicada, en PowerShell:
  - `$env:BASE_URL="https://idea-grafica.medinanataniel7.workers.dev"; npx playwright test`: la tienda, `access.spec.ts` (el panel pide login) y `seo.spec.ts`. Los specs `admin-*` se saltean, porque Access no deja entrar.
  - Con `$env:SLOW_NETWORK="1"` además, simula la red del celular de Lighthouse (1,6 Mbps y 150 ms) y alarga las esperas.
