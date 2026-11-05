# worker

Backend: Cloudflare Worker con Hono, rutas `/api/*`. Es el equivalente a la capa de controllers/services de Spring Boot.

- `index.ts`: arma la app, monta las rutas y el manejador de errores. Lo que no es `/api` va a los archivos estáticos (fallback SPA).
- `routes/`: un archivo por recurso (como un `@RestController` cada uno).
- `middleware/`: manejo central de errores (`{ error: { code, message } }`) y, más adelante, auth.
- `db/`: esquema de Drizzle y acceso a D1.

## API pública (solo lectura)

| Ruta                                                     | Devuelve                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| `GET /api/settings`                                      | Settings del negocio                                               |
| `GET /api/categories`                                    | Categorías visibles con `productCount`, sin las vacías             |
| `GET /api/products?category=&q=&featured=1&page=&limit=` | `{ items, total, page, limit }` (`limit` máx. 100, por defecto 24) |
| `GET /api/products/:slug`                                | Producto visible con imágenes y `categoryIds`, o 404               |

## API de administración (`/api/admin/*`)

Protegida dos veces: Cloudflare Access (aplicación self-hosted sobre `/admin` y `/api/admin`, política con los emails autorizados) y el middleware `middleware/access.ts`, que exige identidad en cada ruta:

1. Si el runtime trae `ctx.access` (en local, simulado por `access.dev` de `wrangler.jsonc` con `admin@dev.local`), usa su email, siempre que el `aud` sea `ACCESS_AUD`.
2. Si no, valida con `jose` el JWT del header `Cf-Access-Jwt-Assertion`: firma contra las claves de `TEAM_DOMAIN/cdn-cgi/access/certs`, emisor `TEAM_DOMAIN` y audiencia `ACCESS_AUD`.
3. Sin identidad válida: 401 `unauthorized`.

| Ruta                | Devuelve                    |
| ------------------- | --------------------------- |
| `GET /api/admin/me` | `{ email }` del autenticado |

`routes/admin.test.ts` recorre todas las rutas registradas bajo `/api/admin` y falla si alguna responde sin identidad.

Los parámetros se validan con Zod (`src/shared/api-schema.ts`): si no cumplen, 400 `invalid_query`. Las respuestas exitosas llevan `Cache-Control: public, max-age=60`. Una lista de productos usa 4 consultas (total, página, imágenes, categorías), sin importar cuántos productos traiga. Los tests (`routes/public.test.ts`) corren contra una D1 local con las migraciones aplicadas y datos de `test/seed.ts`.
