---
target: product page
total_score: 23
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 0
target_identity: "file:D:\\idea-grafica\\src\\pages\\ProductPage.tsx"
target_fingerprint: "sha256:fa45b32ee8ee29675f2c00ccacf9e3542fb340f9e13a935d4e8347c6c1593b26"
target_path: "D:\\idea-grafica\\src\\pages\\ProductPage.tsx"
timestamp: 2026-11-04T17-54-41Z
slug: src-pages-productpage-tsx
---
⚠️ DEGRADED: single-context (no se lanzaron sub-agentes; A y B corrieron en el mismo contexto)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Agregar y Consultar no responden todavía (fase 2): ningún feedback al tocarlos |
| 2 | Match System / Real World | 3 | Voseo y lenguaje de papelería bien |
| 3 | User Control and Freedom | 3 | Falta "limpiar filtros" a la vista cuando hay chip o búsqueda activos |
| 4 | Consistency and Standards | 3 | Sistema coherente con DESIGN.md |
| 5 | Error Prevention | 3 | Stepper no baja del mínimo |
| 6 | Recognition Rather Than Recall | 3 | Chips y migas visibles |
| 7 | Flexibility and Efficiency | n/a | Superficie de catálogo |
| 8 | Aesthetic and Minimalist Design | 3 | Destacados se repiten en el catálogo |
| 9 | Error Recovery | 3 | Estado vacío con salida por WhatsApp |
| 10 | Help and Documentation | n/a | Superficie de catálogo |
| **Total** | | **23/32** | **Good (72%)** |

## Priority Issues

- [P1] Los chips filtran un catálogo que queda dos pantallas más abajo. Fix: mover la fila al encabezado del catálogo o repetir una versión compacta ahí.
- [P1] Los 6 destacados reaparecen al empezar el catálogo (home de ~6000px en celular). Fix: excluir destacados del catálogo cuando no hay filtro, o limitar Destacados a 4.
- [P2] Página de producto en celular: los botones de compra quedan a ~1100px, bajo el pliegue. Fix: barra fija inferior con Agregar al carrito.
- [P2] Foco por teclado en la tarjeta: solo se marca el nombre. Fix: aro de foco en toda la tarjeta con has-[a:focus-visible].
- [P2] Dos botones rellenos por tarjeta (Agregar amarillo + WhatsApp tinta) compiten; 15 botones amarillos iguales en el catálogo.

## Minor

- Rayitos del hero flotan sin conexión en celular.
- Con 2 relacionados la fila queda a medias en escritorio.
- El botón flotante de WhatsApp tapa el borde de tarjetas en celular.
- No se muestra un total estimado por la cantidad elegida en la página de producto.
- Detector automático: 0 hallazgos en src/pages y src/components.
