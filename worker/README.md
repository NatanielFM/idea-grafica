# worker

Backend: Cloudflare Worker con Hono, rutas `/api/*`. Es el equivalente a la capa de controllers/services de Spring Boot.

- `index.ts`: arma la app, monta las rutas y el manejador de errores. Lo que no es `/api` va a los archivos estáticos (fallback SPA).
- `routes/`: un archivo por recurso (como un `@RestController` cada uno).
- `middleware/`: manejo central de errores (`{ error: { code, message } }`) y, más adelante, auth.
- `db/`: esquema de Drizzle y acceso a D1.
