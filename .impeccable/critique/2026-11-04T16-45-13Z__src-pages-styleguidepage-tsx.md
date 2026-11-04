---
target: /guia-de-estilo
total_score: 15
max_score: 20
na_heuristics: 3,5,7,9,10
p0_count: 0
p1_count: 0
target_identity: "file:D:\\idea-grafica\\src\\pages\\StyleGuidePage.tsx"
target_fingerprint: "sha256:6f6c0524b9333a231c87b57e0598ad6fbfce1b18a397ddb18aa99595f113232c"
target_path: "D:\\idea-grafica\\src\\pages\\StyleGuidePage.tsx"
timestamp: 2026-11-04T16-45-13Z
slug: src-pages-styleguidepage-tsx
---
# Critique /guia-de-estilo

Resumen: 15/20 (Bueno). Heurísticas n/a: 3,5,7,9,10.

P2 hover tinta/whatsapp invisible (sombra sello Tinta sobre Tinta, contradicción interna de DESIGN.md).
P2 chip 40px vs área táctil 44px (resuelto con ::after; DESIGN.md se contradice).
P2 Badge contador sin contexto accesible; rebota en el primer render.
P3 foco: box-shadow del foco global puede perder contra shadow-sello en hover (sin verificar).
P3 Resaltador cubre 35-90% de la caja de línea, no de la letra.
P3 tokens faltantes en DESIGN.md (rol botón 15px, label/product/price en @theme).
P3 layout de la guía: tarjetas de botones con alturas desparejas en 1280.
