# worker

Backend: Cloudflare Worker con Hono, rutas `/api/*`. Es el equivalente a la capa de controllers/services de Spring Boot.

- `index.ts`: arma la app, monta las rutas y el manejador de errores. Lo que no es `/api` va a los archivos estáticos (fallback SPA).
- `routes/`: un archivo por recurso (como un `@RestController` cada uno).
- `middleware/`: manejo central de errores (`{ error: { code, message } }`), validación con Zod y auth (`access.ts`).
- `db/`: esquema de Drizzle, acceso a D1 y slugs.

## API pública (solo lectura)

| Ruta                                                     | Devuelve                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| `GET /api/settings`                                      | Settings del negocio                                               |
| `GET /api/categories`                                    | Categorías visibles con `productCount`, sin las vacías             |
| `GET /api/products?category=&q=&featured=1&page=&limit=` | `{ items, total, page, limit }` (`limit` máx. 100, por defecto 24) |
| `GET /api/products/:slug`                                | Producto visible con imágenes y `categoryIds`, o 404               |

Los parámetros se validan con Zod (`src/shared/api-schema.ts`): si no cumplen, 400 `invalid_query`. Las respuestas exitosas llevan `Cache-Control: public, max-age=60`. Una lista de productos usa 4 consultas (total, página, imágenes, categorías), sin importar cuántos productos traiga. Los tests (`routes/public.test.ts`) corren contra una D1 local con las migraciones aplicadas y datos de `test/seed.ts`.

## API de administración (`/api/admin/*`)

Protegida dos veces: Cloudflare Access (aplicación self-hosted sobre `/admin` y `/api/admin`, política con los emails autorizados) y el middleware `middleware/access.ts`, que exige identidad en cada ruta:

1. Si el runtime trae `ctx.access` (en local, simulado por `access.dev` de `wrangler.jsonc` con `admin@dev.local`), usa su email, siempre que el `aud` sea `ACCESS_AUD`.
2. Si no, valida con `jose` el JWT del header `Cf-Access-Jwt-Assertion`: firma contra las claves de `TEAM_DOMAIN/cdn-cgi/access/certs`, emisor `TEAM_DOMAIN` y audiencia `ACCESS_AUD`.
3. Sin identidad válida: 401 `unauthorized`.

Además, en todo `/api/admin` (`routes/admin.ts`):

- `csrf()` de Hono: un formulario de otro sitio (multipart, `text/plain` o sin cuerpo) recibe 403 aunque el navegador mande la cookie de Access. Los cuerpos JSON tienen que llegar con `Content-Type: application/json` (si no, 415), y eso un sitio ajeno no lo puede mandar sin CORS.
- `bodyLimit`: más de 10 MB y algo (dos fotos de 5 MB) da 413 antes de leer el cuerpo.
- Todas las respuestas llevan `Cache-Control: no-store`.
- `preview_urls: false` en `wrangler.jsonc`: las URLs por versión no pasan por Access.
- `public/_headers` prohíbe mostrar la tienda y el panel dentro de un iframe (clickjacking).
- `npm run db:backup` exporta la base de producción a `backups/` (fuera de git).

| Ruta                                     | Hace                                                                                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `GET /api/admin/me`                      | `{ email }` del autenticado                                                                  |
| `GET /api/admin/categories`              | Todas (también ocultas) con `productCount` de todos sus productos                            |
| `POST /api/admin/categories`             | Crea; slug automático y al final de la lista. 201                                            |
| `PUT /api/admin/categories/:id`          | Edita nombre, descripción y visibilidad. El slug no cambia                                   |
| `DELETE /api/admin/categories/:id`       | Borra la categoría, no sus productos: `{ uncategorizedProducts }`                            |
| `PATCH /api/admin/categories/reorder`    | Body `[{ id, sortOrder }]`. 204                                                              |
| `GET /api/admin/products`                | `?q=&category=<id>&uncategorized=1&visibility=visible\|hidden&page=&limit=`, también ocultos |
| `GET /api/admin/products/:id`            | Producto con categorías ocultas e imágenes con `thumbUrl` y `r2Key`                          |
| `POST /api/admin/products`               | Crea con categorías e imágenes. 201                                                          |
| `PUT /api/admin/products/:id`            | Reemplaza todo (categorías e imágenes incluidas). El slug no cambia                          |
| `DELETE /api/admin/products/:id`         | Borra el producto, sus imágenes y vínculos. 204                                              |
| `POST /api/admin/products/:id/duplicate` | Copia oculta llamada "… (copia)". 201                                                        |
| `PATCH /api/admin/products/:id`          | Solo `isVisible` y/o `isFeatured`                                                            |
| `GET` / `PUT /api/admin/settings`        | Lee y guarda todos los settings juntos                                                       |
| `POST /api/admin/uploads`                | Multipart `image` + `thumb` (JPEG, PNG o WebP, 5 MB c/u) → `{ url, thumbUrl, r2Key }`. 201   |
| `GET /api/admin/stats`                   | Pedidos y consultas de los últimos 30 días y los 5 más consultados (pantalla Resumen)        |

- Los cuerpos se validan con los esquemas de `src/shared/admin-schema.ts` (los mismos que usan los formularios). Si no cumplen, o el JSON está roto: 400 `invalid_body`.
- Slug: `slugify` de `src/shared/slug.ts` (sin tildes, minúsculas, guiones); si ya existe, `-2`, `-3`… Se genera al crear y no cambia al renombrar, para no romper links compartidos.
- Cada escritura actualiza `updated_at` (y `search_text` en productos). Las que tocan varias tablas van en un `db.batch()` (una transacción de D1).
- `routes/admin.test.ts` recorre todas las rutas registradas bajo `/api/admin` y falla si alguna responde sin identidad. Los tests de cada endpoint usan `test/admin.ts`, que simula `ctx.access`.

## Fotos (R2)

- Bucket `idea-grafica-images`, binding `IMAGES`. En local (`npm run dev` y tests) es un R2 simulado.
- El navegador achica antes de subir (`src/lib/upload-image.ts`): lado mayor de 1600 px y una miniatura de 600 px para las tarjetas, en WebP con calidad 0,82 (JPEG si el navegador no sabe codificar WebP).
- `POST /api/admin/uploads` reconoce el tipo por los primeros bytes (no por lo que dice el navegador) y guarda `products/<uuid>.webp` y `products/<uuid>-thumb.webp`.
- `GET /img/<clave>` es público: lee de R2 con `Cache-Control: public, max-age=31536000, immutable` y `ETag` (304 con `If-None-Match`); 404 si no existe. Está en `run_worker_first` para que no lo tome el fallback SPA.
- Al sacar una foto de un producto (PUT) o borrarlo, sus objetos se borran de R2, salvo que otra fila los use (un duplicado comparte las fotos del original).
- La tienda recibe `thumbUrl` (las tarjetas la usan) pero nunca `r2Key`.

## Páginas para compartir y buscadores (`routes/seo.ts`)

WhatsApp, Facebook y Google leen el HTML sin ejecutar JavaScript, así que el Worker atiende primero (`run_worker_first`) `/`, `/producto/*` y `/categoria/*`: toma el `index.html` de la SPA y con `HTMLRewriter` le pone el título y agrega descripción, canonical, Open Graph, Twitter y JSON-LD con los datos de D1. Las URLs absolutas salen de `SITE_URL`.

- Inicio: `Organization` con el Instagram en `sameAs`. Producto: `Product`, con `offers` solo si tiene precio (`AggregateOffer` con `lowPrice` si es "Desde").
- `og:image`: la primera foto del producto que no sea SVG; si no hay, `/og-default.png` (1200 × 630). Esa imagen y los íconos de la bombita (`public/icons/`) los genera `node scripts/brand-assets.ts`.
- Producto o categoría inexistente u oculta: 404 con `noindex` (la SPA muestra "Página no encontrada").
- `/sitemap.xml` (inicio, categorías y productos visibles), `/robots.txt` (sin `/admin` ni `/api`) y `/manifest.webmanifest` (nombre de settings).

## Métricas

- **Cloudflare Web Analytics** (visitas, páginas, países, dispositivos; sin cookies): `routes/seo.ts` agrega el script de Cloudflare al HTML que arma el Worker si `CF_ANALYTICS_TOKEN` (vars de `wrangler.jsonc`) tiene el token del sitio. Vacío = sin medición (local y tests). El panel no lo lleva.
- **`POST /api/events`** `{ type: 'order' | 'inquiry', productIds }` (`routes/events.ts`): la tienda avisa al tocar "Confirmar pedido" (todos los productos del carrito) y "Consultar" (uno). Suma 1 en `daily_stats`: una fila por día (hora de Argentina) y producto, más la fila `product_id = ''` con el total del día (un pedido de 3 productos es 1 pedido). Upsert: un clic nunca crea una fila por clic. Solo cuentan productos visibles; un id inventado no escribe nada.
- Validación con `EventSchema` (`src/shared/api-schema.ts`), cuerpo de 8 KB como máximo, `Content-Type: application/json` obligatorio (415) y **30 avisos por minuto por IP** con el binding `EVENTS_LIMITER` (Rate Limiting de Workers, en el borde y sin escribir en D1): 429.
- Contra producción, los tests e2e responden `/api/events` sin llegar al Worker (`tests/e2e/fixtures.ts`): no suman en el Resumen.
