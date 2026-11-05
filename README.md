# Idea Gráfica — Catálogo web

Catálogo online de **Idea Gráfica**, un emprendimiento de diseño gráfico y papelería personalizada de Posadas, Misiones (tarjetas, bolsas, regalos, almanaques, agendas). *Hacemos realidad tus ideas.*

Los clientes navegan el catálogo, arman un carrito y **el pedido sale por WhatsApp**: no hay pagos online ni cuentas de cliente. La dueña maneja todo (productos, fotos, categorías, número de WhatsApp) desde un panel propio, sin tocar código. Su guía está en [docs/GUIA-PANEL.md](docs/GUIA-PANEL.md).

**En vivo:** https://idea-grafica.medinanataniel7.workers.dev

## Capturas

| Celular (360 px) | Escritorio (1280 px) |
| --- | --- |
| ![Inicio en el celular](docs/img/home-celular.png) | ![Inicio en escritorio](docs/img/home-escritorio.png) |
| ![Catálogo filtrado por categoría en el celular](docs/img/catalogo-celular.png) | ![Catálogo filtrado por categoría en escritorio](docs/img/catalogo-escritorio.png) |
| ![Producto en el celular](docs/img/producto-celular.png) | ![Producto en escritorio](docs/img/producto-escritorio.png) |
| ![Carrito abierto en el celular](docs/img/carrito-celular.png) | ![Carrito abierto en escritorio](docs/img/carrito-escritorio.png) |

Panel de administración (la versión publicada está detrás de un login, así que esta captura es del entorno local con una identidad simulada y datos de ejemplo):

![Panel: lista de productos](docs/img/guia/2-productos.png)

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, Vite, React Router, Tailwind CSS v4, TypeScript estricto |
| Estado | Zustand (carrito, persistido en `localStorage`), TanStack Query (datos del servidor) |
| Formularios | React Hook Form + Zod (los mismos esquemas validan en frontend y backend) |
| Backend | Hono sobre Cloudflare Workers (`/api/*`), en el mismo proyecto |
| Base de datos | Cloudflare D1 (SQLite) + Drizzle ORM |
| Imágenes | Cloudflare R2, achicadas en el navegador antes de subirlas |
| Seguridad del panel | Cloudflare Access (login por código al correo) + validación del JWT en el Worker |
| Tests | Vitest (unitarios y de API contra una D1 local) y Playwright (e2e + accesibilidad con axe) |
| CI/CD | GitHub Actions en cada pull request; deploy en Cloudflare, plan gratuito |

## Arquitectura

```mermaid
flowchart LR
    Cliente["Cliente<br/>(celular / PC)"] -->|HTML, JS, CSS| Assets["Archivos estáticos<br/>(SPA React)"]
    Cliente -->|/api/*, /img/*, SEO| Worker["Worker (Hono)"]
    Duena["Dueña"] -->|/admin| Access{"Cloudflare Access<br/>código al correo"}
    Access -->|JWT| Worker
    Worker --> D1[("D1<br/>productos, categorías,<br/>settings, métricas")]
    Worker --> R2[("R2<br/>fotos")]
    Cliente -->|"Confirmar pedido"| WA["WhatsApp (wa.me)"]
```

- Un solo Worker sirve la API y la SPA. Las rutas `/api/*`, `/img/*` y las que necesitan SEO (`/`, `/producto/*`, `/categoria/*`, `sitemap.xml`) pasan primero por el Worker; el resto lo resuelven los archivos estáticos con *fallback* a `index.html`.
- El Worker le agrega al HTML de cada producto el título, Open Graph y JSON-LD, para que se vea bien al compartir por WhatsApp o Instagram.
- El carrito vive en el navegador. Al confirmar, se arma un mensaje y se abre `wa.me` con el número guardado en la base (`settings`), no escrito en el código.

## Cómo correrlo en local

Requisitos: Node 24 y npm.

```bash
npm ci
cp .env.example .env              # variables del frontend
cp .dev.vars.example .dev.vars    # opcional: pisa variables del Worker
npm run db:migrate:local          # crea las tablas en una D1 local
npm run db:seed:local             # carga productos de ejemplo
npm run dev                       # http://localhost:5173
```

El panel (`/admin`) funciona en local con una identidad simulada (`access.dev` en `wrangler.jsonc`): no necesitás cuenta de Cloudflare. D1 y R2 también son simulados.

Comandos útiles:

| Comando | Qué hace |
| --- | --- |
| `npm run lint` / `npm run typecheck` | ESLint y TypeScript |
| `npm test` | Tests unitarios y de API (Vitest) |
| `npx playwright test` | Tests e2e a 360, 768 y 1280 px (levanta `npm run dev` solo) |
| `npm run build` | Compila para producción |
| `npm run db:backup` | Respaldo de la base de producción en `backups/` (no se sube a git) |

Contra la versión publicada: `BASE_URL=https://... npx playwright test` (ver [tests/e2e/README.md](tests/e2e/README.md)).

## Cómo desplegarlo

1. Una cuenta de Cloudflare (alcanza con el plan gratuito) y `npx wrangler login`.
2. Crear la base y el bucket, y pegar el `database_id` en `wrangler.jsonc`:
   ```bash
   npx wrangler d1 create idea-grafica-db
   npx wrangler r2 bucket create idea-grafica-images
   ```
3. Cargar las tablas en producción: `npm run db:migrate:remote` (y `npm run db:seed:remote` solo si querés los datos de ejemplo).
4. Poner la URL pública en `SITE_URL` (`wrangler.jsonc`) y en la variable de build `VITE_SITE_URL`.
5. Proteger `/admin` y `/api/admin` con una aplicación de **Cloudflare Access** (Zero Trust) con una política por correo, y copiar `TEAM_DOMAIN` y `ACCESS_AUD` a `wrangler.jsonc`. Ojo: hay que habilitar *One-time PIN* como método de login. Los correos autorizados viven **solo** en la política de Access, nunca en el código.
6. `npm run deploy`. Para deploy automático, conectar el repositorio de GitHub desde Workers & Pages.

## Decisiones técnicas y por qué

- **Todo en Cloudflare, plan gratuito.** El negocio es chico y no tiene presupuesto para infraestructura. Los límites gratuitos de Workers (100.000 pedidos por día), D1 (5 GB, 5 millones de lecturas por día) y R2 (10 GB, sin costo de salida) sobran para un catálogo, y no hay servidor que mantener. Se aprovecha la caché: las respuestas públicas llevan `Cache-Control` y las fotos, `immutable` por un año. *(Verificá los números vigentes en la documentación de Cloudflare: cambian.)*
- **Un solo proyecto (frontend + API).** Un deploy, un repositorio, tipos y esquemas Zod compartidos en `src/shared/`. Cambiar un campo se rompe en compilación, no en producción.
- **WhatsApp en lugar de pagos online.** Es como ya vende la dueña. Evita pasarelas de pago, cuentas de clientes y datos sensibles. Por eso el total del carrito es siempre *estimado*.
- **Categorías dinámicas.** Son datos, no código: la dueña las crea, ordena, oculta y elimina. Un producto puede tener varias o ninguna (tabla intermedia).
- **Precios en pesos enteros**, con `Intl.NumberFormat("es-AR")`. Sin decimales no hay errores de redondeo; el precio es opcional (*Precio a consultar*).
- **Fotos achicadas en el navegador.** Se convierten a WebP (1600 px y una miniatura de 600 px) antes de subirlas: se ahorra ancho de banda de subida y espacio del R2.
- **Seguridad en dos capas.** Cloudflare Access frena el acceso en el borde y el Worker vuelve a validar el JWT (`jose`: firma, emisor y audiencia) en cada ruta de `/api/admin`. Si Access se configura mal, la API igual responde 401. Las URLs de vista previa por versión están desactivadas porque saltearían Access.
- **Métricas sin cookies ni datos personales.** Web Analytics de Cloudflare más un contador propio de "pedidos" y "consultas" (tabla diaria en D1), con límite de 30 avisos por minuto por IP, que se muestra en el Resumen del panel.
- **Accesibilidad y mobile-first.** La mayoría llega desde Instagram o WhatsApp en el celular: contraste AA, foco visible, áreas táctiles de 44 px, texto alternativo obligatorio en las fotos. Axe corre dentro de los tests e2e.
- **Diseño guiado por tokens.** `DESIGN.md` es la fuente de verdad visual; sus valores viven como variables `@theme` de Tailwind.

## Qué aprendí viniendo de Spring Boot

| Spring Boot / Java | Acá |
| --- | --- |
| `@RestController` + `@Service` | Rutas de Hono (`worker/routes/`) y acceso a datos en `worker/db/` |
| Bean Validation / DTOs | Esquemas Zod: validan en runtime **y** generan los tipos de TypeScript |
| JPA / Hibernate + Flyway | Drizzle ORM: el esquema se escribe en TypeScript y genera migraciones SQL que aplica Wrangler |
| `application.properties` + secretos | `wrangler.jsonc` (`vars`), `.dev.vars` en local y `wrangler secret` en producción |
| Spring Security (filtro de JWT) | Middleware de Hono que valida el JWT de Cloudflare Access |
| `@ControllerAdvice` | `app.onError`: un único manejador que devuelve `{ error: { code, message } }` |
| JUnit + MockMvc / Testcontainers | Vitest contra una D1 local real, y Playwright para el navegador |
| Maven (`mvn verify`) | `npm run lint && npm run typecheck && npm test && npm run build` |
| Tomcat + JAR | Un Worker que se ejecuta en el borde y arranca en milisegundos, sin servidor propio |

Lo que más me costó: pensar en un entorno sin servidor (no hay un proceso largo ni disco; todo es D1, R2 y caché), acostumbrarme a que los tipos de TypeScript desaparecen al ejecutar (por eso Zod en los bordes) y entender el estado de React (qué es del servidor, con TanStack Query, y qué es del cliente, con Zustand).

## Estructura

```
src/components   componentes de React
src/pages        páginas (tienda y panel)
src/lib          lógica pura y testeable
src/shared       tipos y esquemas Zod compartidos con el Worker
worker/          backend (Hono): routes, middleware, db (Drizzle + migraciones)
tests/e2e        tests de Playwright
docs/            guía para la dueña y capturas
DESIGN.md        sistema de diseño
```
