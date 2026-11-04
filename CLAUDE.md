# Idea Gráfica — Catálogo web

## Qué es

Catálogo online de Idea Gráfica, un emprendimiento de diseño gráfico y papelería personalizada de Posadas, Misiones (tarjetas, bolsas, regalos, almanaques, agendas, etc.). Lema: Hacemos realidad tus ideas.
Los clientes arman un carrito y el pedido se envía por WhatsApp. No hay pagos online ni cuentas de cliente.

## Datos del negocio

- WhatsApp: 5493765497890 (formato wa.me: solo dígitos, con 54 y 9)
- Instagram: https://www.instagram.com/ideagraficaposadas/
- URL pública: https://idea-grafica.medinanataniel7.workers.dev (workers.dev, gratuita; más adelante, el dominio propio). Se lee de SITE_URL (Worker, vars en wrangler.jsonc) y VITE_SITE_URL (frontend: .env local y variable de build en Cloudflare). Nunca escribas la URL a mano en el código.
- Estos valores van en settings y en variables de entorno, nunca escritos en componentes.

## Sobre mí

Soy desarrollador junior. Vengo de Spring Boot, Maven, MySQL, HTML, CSS y JavaScript. Es mi primer proyecto con Node.js, TypeScript y React.

- Explicame en español cada decisión importante en 2 a 4 líneas. Cuando ayude, comparalo con su equivalente en Spring Boot o Java.
- No agregues dependencias sin decirme para qué sirve cada una.
- Trabajá en pasos chicos y al final decime cómo probar lo que hiciste.
- Si algo de este archivo o de DESIGN.md contradice lo que te pido, avisame antes de seguir.

## Skills

- Antes de cada tarea, revisá qué skills tenés instaladas y usá las que correspondan, aunque el prompt no las nombre. Al final decime cuáles usaste y para qué.
- impeccable: para crear, revisar (audit, critique) y pulir (polish) la interfaz. DESIGN.md ya existe y es la fuente de verdad: nunca lo sobrescribas ni lo regeneres. Si impeccable quiere cambiarlo, proponeme el cambio y esperá mi respuesta. Puede guardar el contexto del negocio en sus propios archivos (por ejemplo PRODUCT.md).
- UI UX Pro Max: para reglas de UX y accesibilidad (tarjetas de producto, carrito, formularios, paneles de administración). Ignorá sus sugerencias de paleta y tipografía: mandan las de DESIGN.md.
- Playwright: para comprobar en un navegador real. Sacá capturas a 360, 768 y 1280 px y miralas antes de dar una pantalla por terminada. Los flujos importantes quedan como tests e2e en tests/e2e.

## Stack

- TypeScript en modo estricto en todo el proyecto
- Frontend: React + Vite + React Router + Tailwind CSS v4
- Carrito: Zustand con persistencia en localStorage
- Datos del servidor: TanStack Query (desde la fase 3)
- Formularios y validación: React Hook Form + Zod
- Backend: Hono sobre Cloudflare Workers, en el mismo proyecto, rutas /api/*
- Base de datos: Cloudflare D1 + Drizzle ORM (desde la fase 3)
- Imágenes: Cloudflare R2 (desde la fase 4)
- Seguridad del panel: Cloudflare Access sobre /admin y /api/admin
- Tests: Vitest (unitarios) y Playwright (e2e)
- Deploy: plan gratuito de Cloudflare, con deploy automático desde GitHub

## Reglas de diseño

- DESIGN.md es la fuente de verdad visual. Usá sus tokens (variables @theme de Tailwind). No inventes colores, tipografías, radios ni sombras que no estén en DESIGN.md.
- Mobile-first: la mayoría de los clientes llega desde Instagram o WhatsApp en el celular.
- Accesibilidad: contraste AA, foco visible, áreas táctiles de 44px como mínimo, texto alternativo en todas las imágenes de productos.
- Nunca texto amarillo sobre fondo claro.

## Reglas de negocio

- Las categorías son dinámicas: la dueña puede crear, renombrar, ordenar, ocultar y eliminar categorías. Nunca escribas nombres de categorías en el código.
- Un producto puede pertenecer a varias categorías o a ninguna.
- El precio es opcional. Sin precio se muestra Precio a consultar. Con priceFrom se muestra Desde $X.
- Precios en pesos argentinos, enteros, formateados con Intl.NumberFormat es-AR, currency ARS, sin decimales.
- Cada producto tiene una cantidad mínima (minQuantity, por defecto 1).
- El número de WhatsApp, el nombre del negocio y los textos de la cinta de avisos salen de settings. Nunca hardcodeados en componentes.
- El total del carrito es siempre estimado: los precios finales se confirman por WhatsApp.
- Textos de la interfaz en español rioplatense con voseo: Agregá, Consultá, Escribinos.

## Convenciones

- Código (variables, funciones, archivos) en inglés. Textos visibles en español.
- src/components: componentes. src/pages: páginas. src/lib: lógica pura y testeable. src/shared: tipos y esquemas Zod compartidos entre frontend y backend. worker/: backend. tests/e2e: tests de Playwright.
- Antes de dar una tarea por terminada: npm run lint, npm run typecheck, npm test y npm run build sin errores.
- No reescribas archivos enteros que no forman parte de la tarea.
- No subas secretos ni emails personales a git. Las claves van en .dev.vars (local) y en wrangler secret (producción).
