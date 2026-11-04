---
target: panel del carrito
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:D:\\idea-grafica\\src\\components\\cart\\CartDrawer.tsx"
target_fingerprint: "sha256:73a3b6917f2737fea0623fc53e7f937fa2d5c12ddc53aadbb3486137a298da79"
target_path: "D:\\idea-grafica\\src\\components\\cart\\CartDrawer.tsx"
timestamp: 2026-11-04T18-49-16Z
slug: src-components-cart-cartdrawer-tsx
---
⚠️ DEGRADED: single-context (se corrió inline, sin sub-agentes: la sesión no los autoriza sin pedido explícito del usuario). Detector corrido después de cerrar la evaluación de diseño. Sin overlay en el navegador: la revisión visual se hizo con capturas de Playwright a 360/768/1280 px.

## Puntaje (heurísticas de Nielsen)

| # | Heurística | Puntaje | Problema clave |
|---|---|---|---|
| 1 | Estado del sistema | 3 | Aviso, contador y pregunta post-envío bien; el aviso no dice qué ni cuántas unidades |
| 2 | Lenguaje del usuario | 3 | Voseo correcto; "Vaciar carrito / Mantenerlo" no responde "¿Pudiste enviar?" |
| 3 | Control y libertad | 2 | Quitar un ítem borra también el detalle escrito, sin deshacer |
| 4 | Consistencia | 3 | Todo sale de DESIGN.md |
| 5 | Prevención de errores | 2 | El nombre obligatorio se descubre recién al confirmar; "Vaciar" es el botón primario de la pregunta |
| 6 | Reconocer, no recordar | 3 | Falta subtotal por ítem |
| 7 | Flexibilidad | 3 | Nombre recordado, Enter envía |
| 8 | Estética minimalista | 3 | Cada fila apila 5 controles de igual peso |
| 9 | Recuperar de errores | 3 | Error claro, foco en el campo, no se pierde nada |
| 10 | Ayuda | 2 | Sin pista de qué va en Detalle y qué en Comentarios |
| **Total** | | **27/40** | **Aceptable (68%)** |

## Veredicto de especificidad

Se siente de Idea Gráfica en la cabecera (Kaushan "Tu pedido", contornos Tinta, estado vacío con bombita) pero el cuerpo es un formulario genérico dentro de un drawer: nada del escritorio de papelería (post-it, garabato) acompaña el momento más importante, que es mandar el pedido. Detector determinístico: 0 hallazgos en src/components/cart.

## Problemas prioritarios

- [P1] El aviso y la tarjeta agregan en silencio la cantidad mínima. "Agregado al carrito" no dice qué ni cuántas; con mínimos de 50 el cliente se entera recién al abrir el panel. Fix: "50 × Stickers personalizados agregados" y mostrar el mínimo en la tarjeta. Comando: /impeccable clarify.
- [P1] Sin subtotal por ítem. Muestra "$ 600 c/u" y un total abajo; el cliente no puede reconstruir la cuenta (50 × $ 600). Fix: "50 × $ 600 = $ 30.000" bajo el stepper (para "Desde": "Desde $ 30.000"). Comando: /impeccable layout.
- [P1] "Vaciar carrito" es el botón primario de la pregunta post-envío, y el panel aparece apenas se abre WhatsApp. Si el envío falló o no se abrió la pestaña, un toque de más borra el pedido con todos los detalles. Fix: botones "Sí, lo envié" (vacía) y "No, volver al pedido" (mantiene), el seguro como primario; esperar el regreso a la pestaña para preguntar. Comando: /impeccable clarify.
- [P2] Quitar no se puede deshacer y pierde el detalle de personalización. Fix: aviso "Quitaste X · Deshacer". Comando: /impeccable harden.
- [P2] En 360 px, tres ítems empujan Nombre y Comentarios muy abajo; el pie fijo ocupa ~170 px (≈220 px con la pregunta). El error de nombre aparece fuera de la vista hasta que el foco lo trae. Fix: compactar el pie y mostrar el nombre antes de la lista o validar al salir del campo. Comando: /impeccable adapt.
- [P2] Cada fila apila nombre, precio, mínimo, stepper, papelera con contorno y un link subrayado con el mismo peso. Fix: bajar el peso del "Mínimo" y del link, agrupar stepper y papelera en una sola línea. Comando: /impeccable quieter.
- [P3] El aviso desaparece a los 3 s con un botón de acción: un usuario de teclado o lector de pantalla no llega. Fix: pausar con hover/foco. Comando: /impeccable harden.

## Personas

- **Casey (celular, una mano):** el cierre (X) está arriba a la derecha, fuera del pulgar; el botón principal sí está abajo y siempre visible.
- **Riley (casos límite):** agrega algo de mínimo 50, recarga, y el detalle sigue; pero quitar y volver a agregar pierde el detalle. Un nombre de 60+ caracteres da error claro.
- **Jordan (primera vez):** no sabe qué es "Detalle de personalización" frente a "Comentarios"; no sabe que recién ahí se elige envío o retiro.

## Observaciones menores

- La miniatura usa el nombre como alt, y el nombre está al lado: el lector lo anuncia dos veces.
- El pie dice "A confirmar" en vez del total cuando nada tiene precio: correcto, pero sin explicación.
- Sin cierre animado en Safari/Firefox (solo Chromium anima `display`): degrada a corte seco.

## Preguntas

- ¿Y si el panel se sintiera como una hoja de pedido de papelería (renglones, un post-it para el total)?
- ¿Hace falta pedir comentarios generales además del detalle por ítem?
