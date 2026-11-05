# Idea Gráfica — Style Reference

> papelería sobre el escritorio: papel crema, resaltador amarillo y tinta negra

**Theme:** light
**Producto:** catálogo online con carrito que deriva pedidos a WhatsApp
**Marca:** Idea Gráfica — _Hacemos realidad tus ideas_

Adaptación del sistema "sticker-book" de referencia a la identidad de Idea Gráfica. Se conservan la lógica de contornos negros, las formas redondeadas, la ausencia de sombras difusas y gradientes, y los elementos decorativos sueltos. Cambian la paleta (de arcoíris a **dos colores: amarillo y negro**, sobre neutros cálidos), la tipografía (manuscrita + sans redondeada en lugar de display comprimida) y el propósito (catálogo de productos en lugar de landing).

La página tiene que sentirse como un escritorio de papelería: una hoja crema, palabras subrayadas con resaltador amarillo, garabatos hechos con fibra negra (corazones, rayitos, subrayados), post-its pegados un poco torcidos y la bombita del logo. Lo decorativo vive en el hero, en los títulos de sección y en los estados vacíos. **El catálogo en sí es ordenado y legible**, porque las fotos de los productos son las protagonistas.

### Diferenciarse de Mercado Libre

Amarillo y negro se pueden confundir con Mercado Libre. Para evitarlo:

- El header **no** es una barra amarilla de lado a lado: es crema con una línea de tinta abajo.
- El amarillo de la marca es dorado y cálido (`#FFD43B`), no el amarillo limón de ML.
- No se usa azul en ningún lugar.
- El tono lo dan la tipografía manuscrita, el resaltador y los garabatos, que ML no tiene.

---

## Tokens — Colors

La marca es **amarillo + negro**. El resto son neutros cálidos (papel y grafito) que sostienen la lectura. No se agregan otros tonos.

| Name             | Value     | Token                    | Role                                                                                                                                           |
| ---------------- | --------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Tinta            | `#1A1A1A` | `--color-tinta`          | Texto principal, contornos de botones, tarjetas e inputs, fondo del botón principal, cinta de avisos y footer. Es la "fibra negra" de la marca |
| Amarillo Idea    | `#FFD43B` | `--color-amarillo`       | Color de marca. Resaltador detrás de palabras, botón Agregar, chip activo (como texto sobre Tinta), badge del carrito, foco visible            |
| Amarillo Post-it | `#FFE680` | `--color-postit`         | Post-its, badges de "Destacado", fondo de avisos suaves                                                                                        |
| Amarillo Suave   | `#FFF6D1` | `--color-amarillo-suave` | Fondo de bandas de sección alternas y fondo de las imágenes de producto                                                                        |
| Papel            | `#FBF7EF` | `--color-papel`          | Fondo de toda la página (la hoja crema)                                                                                                        |
| Blanco           | `#FFFFFF` | `--color-blanco`         | Superficie de tarjetas, inputs, panel del carrito, botones de contorno                                                                         |
| Grafito          | `#4A4740` | `--color-grafito`        | Texto secundario: descripciones, metadatos (8,6:1 sobre Papel)                                                                                 |
| Lápiz            | `#6F6A5F` | `--color-lapiz`          | Texto terciario: captions, placeholders, ayudas (5,1:1 sobre Papel)                                                                            |
| Borde Suave      | `#E7E0D0` | `--color-borde`          | Divisores internos y bordes de elementos no interactivos                                                                                       |

### Estados (solo funcionales, solo en formularios y en el panel)

| Name        | Value     | Token                 | Role                                                                   |
| ----------- | --------- | --------------------- | ---------------------------------------------------------------------- |
| Error       | `#C62828` | `--color-error`       | Texto y borde de campos inválidos, mensajes de error. Nunca decorativo |
| Error Suave | `#FDECEA` | `--color-error-suave` | Fondo de avisos de error                                               |

El éxito **no** tiene color propio: se comunica con un aviso Tinta + ícono de check en Amarillo.

### Contraste — combinaciones permitidas

| Texto          | Fondo          | Contraste | Uso                                             |
| -------------- | -------------- | --------- | ----------------------------------------------- |
| Tinta          | Papel / Blanco | ~16:1     | Todo                                            |
| Tinta          | Amarillo Idea  | ~10,7:1   | Botón Agregar, resaltador, badges               |
| Amarillo Idea  | Tinta          | ~10,7:1   | Cinta de avisos, chip activo, logo en el footer |
| Blanco / Papel | Tinta          | ~16:1     | Botón principal, footer                         |
| Grafito        | Papel / Blanco | ~8,6:1    | Texto secundario                                |

**Prohibido:** texto Amarillo sobre Papel, Blanco o Amarillo Suave (contraste ~1,4:1, ilegible).

---

## Tokens — Typography

Tres familias, todas gratuitas en Google Fonts e instalables con `@fontsource`.

### Kaushan Script — Display y logo · `--font-display`

- **Substitute:** Yellowtail, Pacifico
- **Weights:** 400
- **Sizes:** 32px, 40px, 56px, 72px, 96px
- **Line height:** 1.05–1.15
- **Letter spacing:** normal
- **Role:** el logotipo "Idea Gráfica", el título del hero y los títulos de sección cortos ("Destacados", "Cómo pedir", "¡Hola, octubre!"). Imita el lettering de pincel de las piezas de la marca. Máximo 4 o 5 palabras por título. Nunca en párrafos, botones, precios ni formularios.

### Caveat — Notas manuscritas · `--font-mano`

- **Substitute:** Patrick Hand, Kalam
- **Weights:** 600, 700
- **Sizes:** 18px, 22px, 28px
- **Line height:** 1.2
- **Role:** texto dentro de post-its, anotaciones al lado de títulos ("¡nuevo!", "los más pedidos"), mensajes de estados vacíos. Es la letra "escrita a mano" del escritorio.

### Nunito — Toda la interfaz · `--font-ui`

- **Substitute:** Quicksand, system-ui
- **Weights:** 400, 600, 700, 800
- **Sizes:** 12px, 14px, 16px, 18px, 22px, 28px, 40px
- **Line height:** 1.2–1.6
- **Letter spacing:** normal en texto; 0.06em en etiquetas en mayúsculas
- **OpenType features:** `"tnum"` en precios y cantidades
- **Role:** cuerpo, navegación, botones, nombres de producto, precios, formularios y todo el panel de administración. Redondeada y amable, combina con lo manuscrito sin perder legibilidad.

### Type Scale

Mobile-first: el primer valor es celular, el segundo escritorio (≥1024px).

| Role         | Family         | Weight | Size                     | Line Height | Token               |
| ------------ | -------------- | ------ | ------------------------ | ----------- | ------------------- |
| caption      | Nunito         | 600    | 12px                     | 1.5         | `--text-caption`    |
| small        | Nunito         | 400    | 14px                     | 1.5         | `--text-small`      |
| body         | Nunito         | 400    | 16px                     | 1.6         | `--text-body`       |
| body-lg      | Nunito         | 400    | 18px                     | 1.6         | `--text-body-lg`    |
| label        | Nunito         | 800    | 12px, mayúsculas, 0.06em | 1.2         | `--text-label`      |
| product-name | Nunito         | 700    | 16px / 18px              | 1.3         | `--text-product`    |
| price        | Nunito         | 800    | 18px / 20px              | 1.2         | `--text-price`      |
| subheading   | Nunito         | 700    | 22px                     | 1.3         | `--text-subheading` |
| heading      | Nunito         | 800    | 28px / 40px              | 1.15        | `--text-heading`    |
| nota         | Caveat         | 700    | 22px / 28px              | 1.2         | `--text-nota`       |
| display-sm   | Kaushan Script | 400    | 32px / 40px              | 1.15        | `--text-display-sm` |
| display      | Kaushan Script | 400    | 48px / 72px              | 1.1         | `--text-display`    |
| display-lg   | Kaushan Script | 400    | 56px / 96px              | 1.05        | `--text-display-lg` |

---

## Tokens — Spacing & Shapes

**Base unit:** 4px · **Density:** cómoda

### Spacing Scale

| Name | Value | Token          |
| ---- | ----- | -------------- |
| 4    | 4px   | `--spacing-4`  |
| 8    | 8px   | `--spacing-8`  |
| 12   | 12px  | `--spacing-12` |
| 16   | 16px  | `--spacing-16` |
| 20   | 20px  | `--spacing-20` |
| 24   | 24px  | `--spacing-24` |
| 32   | 32px  | `--spacing-32` |
| 40   | 40px  | `--spacing-40` |
| 48   | 48px  | `--spacing-48` |
| 64   | 64px  | `--spacing-64` |
| 96   | 96px  | `--spacing-96` |

### Border Radius

| Element                                   | Value                | Token              |
| ----------------------------------------- | -------------------- | ------------------ |
| botones, chips, buscador, stepper         | 9999px (píldora)     | `--radius-pill`    |
| tarjetas de producto, panel del carrito   | 20px                 | `--radius-card`    |
| imágenes dentro de tarjetas               | 14px                 | `--radius-media`   |
| inputs y textareas                        | 14px                 | `--radius-input`   |
| post-its                                  | 4px (papel cuadrado) | `--radius-postit`  |
| secciones destacadas                      | 32px                 | `--radius-section` |

### Bordes

| Uso                                                       | Valor                 | Token            |
| --------------------------------------------------------- | --------------------- | ---------------- |
| Elementos interactivos (botones, tarjetas, inputs, chips) | 1.5px solid Tinta     | `--border-tinta` |
| Divisores y bordes no interactivos                        | 1px solid Borde Suave | `--border-suave` |

### Sombra sello (única sombra permitida)

Sombra dura, sin desenfoque, como un sticker levantado del papel. Solo en hover/presionado de tarjetas y botones, y fija en post-its.

| Estado  | Valor                                         | Token             |
| ------- | --------------------------------------------- | ----------------- |
| Hover   | `4px 4px 0 #1A1A1A` + `translate(-2px, -2px)` | `--shadow-sello`  |
| Post-it | `3px 3px 0 rgba(26,26,26,0.15)`               | `--shadow-postit` |

### Foco visible

`outline: 3px solid #FFD43B; outline-offset: 2px;` y además `box-shadow: 0 0 0 5px #1A1A1A` para que se vea sobre fondos amarillos. Token: `--focus-ring`. Nunca se quita el foco.

### Layout

- **Page max-width:** 1200px (contenido), las bandas de color van de lado a lado
- **Padding lateral:** 16px celular · 24px tablet · 32px escritorio
- **Section gap:** 40px celular · 64px escritorio
- **Card padding:** 12px celular · 16px escritorio
- **Grilla de productos:** 2 columnas (<640px) · 3 (≥640px) · 4 (≥1024px), gap 12px / 20px
- **Área táctil mínima:** 44 × 44px

---

## Components

### Cinta de avisos (Marquee)

**Role:** mensajes cortos que se repiten arriba de todo ("Diseños personalizados", "Pedidos por WhatsApp", "Envíos a todo el país").

Banda Tinta de lado a lado, 32px de alto. Texto Amarillo Idea, Nunito 800 12px en mayúsculas con 0.06em. Entre mensajes, un corazón o un destello dibujado en Amarillo. Se desplaza en bucle lento; con `prefers-reduced-motion` queda quieta mostrando el primer mensaje. Los textos salen de `settings.marqueeMessages`.

### Header

**Role:** navegación fija superior.

Fondo Papel, borde inferior 1.5px Tinta, 64px de alto, fijo al hacer scroll. Izquierda: **Logo**. Centro (escritorio): **Buscador**. Derecha: botón de carrito (ícono de bolsa, 44px, círculo con contorno Tinta) con **Badge** de cantidad. En celular el buscador se reemplaza por un ícono de lupa que lo despliega a todo el ancho.

### Logo

**Role:** identificador de marca.

Ícono de bombita (contorno Tinta, relleno Amarillo, rayitos alrededor) + "Idea Gráfica" en Kaushan Script 28px Tinta. En el footer, el texto pasa a Amarillo sobre Tinta. Debajo, opcional, "Hacemos realidad tus ideas" en Nunito 600 12px Grafito.

### Buscador

Input píldora, fondo Blanco, contorno 1.5px Tinta, 44px de alto, ícono de lupa a la izquierda, placeholder "Buscá tarjetas, bolsas, agendas…" en Lápiz. Foco con `--focus-ring`. Botón para limpiar cuando hay texto.

### Button

Todos píldora (`--radius-pill`), contorno 1.5px Tinta, Nunito 800 15px, padding 12px 20px, mínimo 44px de alto, ícono opcional de 18px a la izquierda. Hover: `--shadow-sello` con 150ms. Presionado: sin sombra, `translate(1px, 1px)`. Deshabilitado: opacidad 0.45, sin sombra.

| Variante   | Fondo         | Texto  | Uso                                                                                                               |
| ---------- | ------------- | ------ | ----------------------------------------------------------------------------------------------------------------- |
| `tinta`    | Tinta         | Blanco | La acción más importante de cada pantalla: "Confirmar pedido por WhatsApp", "Ver catálogo", "Guardar" en el panel |
| `amarillo` | Amarillo Idea | Tinta  | "Agregar al carrito" / "Agregar". Es la acción de compra                                                          |
| `contorno` | Blanco        | Tinta  | Acciones secundarias: "Escribinos por WhatsApp" en el hero, "Seguir mirando", "Cancelar"                          |
| `whatsapp` | Tinta         | Blanco | Igual que `tinta` con el logo de WhatsApp en blanco a la izquierda. "Consultar por WhatsApp"                      |

Versión ícono (cuadrada 44px, círculo): para "Consultar" dentro de la tarjeta de producto y para cerrar paneles.

### Botón flotante de WhatsApp

Círculo de 56px abajo a la derecha (16px de margen), fondo Tinta, logo de WhatsApp en Blanco 28px, anillo de 3px Amarillo Idea. `aria-label="Escribinos por WhatsApp"`. Se oculta cuando el panel del carrito está abierto. Es la única excepción en la que el ícono oficial de WhatsApp aparece grande; el verde de WhatsApp **no** se usa.

### Chip (categorías)

Píldora, 40px de alto, padding 8px 16px, Nunito 700 14px.

- Inactivo: fondo Blanco, contorno 1.5px Tinta, texto Tinta.
- Activo: fondo Tinta, texto Amarillo Idea.
- Hover: fondo Amarillo Suave.

La fila de chips se genera **siempre desde los datos** (categorías dinámicas): "Todos" primero y después las categorías visibles por `sortOrder`. En celular, fila con scroll horizontal sin barra visible; el último chip queda cortado en el borde para indicar que hay más (sin degradé).

### Resaltador

**Role:** el trazo de marcador amarillo detrás de una palabra clave, como en "Octubre" de las piezas de la marca.

SVG de pincel irregular en Amarillo Idea, detrás del texto (z-index menor), un poco más ancho que la palabra (+8% a cada lado), rotado entre -2° y 2°, cubriendo del 35% al 90% de la altura de la letra. Se usa **una vez por título** como máximo. Componente: `<Resaltador>palabra</Resaltador>`.

### Garabatos (Doodles)

**Role:** decoración dibujada a mano con fibra negra.

Set de SVG de trazo Tinta de 2–2.5px, extremos redondeados, sin relleno (o relleno Amarillo en el corazón): corazón, rayitos (3 trazos cortos que irradian), subrayado ondulado, destello, flecha curva. Se ubican alrededor de títulos display y del hero, rotados, nunca alineados a la grilla. Máximo 3 por bloque. `aria-hidden="true"` siempre.

### PostIt

**Role:** notas pegadas: la fórmula "Ideas + Diseño + Impresión = Grandes proyectos", los pasos de "Cómo pedir", avisos de cantidad mínima.

Cuadrado o rectángulo, fondo Amarillo Post-it, `--radius-postit`, `--shadow-postit`, rotado entre -3° y 3°, padding 16px. Texto Caveat 700 22px Tinta. Sin contorno. En la página de producto (aviso de mínimo) va sin rotación para no distraer.

### Polaroid

**Role:** una foto del taller o de un trabajo, pegada en el hero debajo del post-it. La elige la dueña desde Configuración (`settings.heroPhoto`, con texto alternativo obligatorio).

Marco Blanco, `--radius-postit`, `--shadow-postit`, padding 12px con el borde de abajo más ancho (40px), rotada entre -3° y 3° (en el hero, -2°). Foto cuadrada con `object-fit: cover`, sin radio. Sin contorno. Sin foto, el marco muestra la bombita del logo en Tinta sobre Amarillo Suave. Como mucho 240px de ancho en celular y 288px en escritorio.

### Badge

Píldora chica, 24px de alto, padding 2px 10px, Nunito 800 12px.

- Contador del carrito: círculo de 22px, fondo Amarillo Idea, contorno 1.5px Tinta, texto Tinta, posicionado arriba a la derecha del ícono. Al cambiar el número hace un pequeño rebote (scale 1 → 1.2 → 1, 250ms).
- "Destacado" / "Nuevo" en tarjetas: fondo Amarillo Post-it, contorno 1.5px Tinta, rotado -4°, arriba a la izquierda de la imagen.

### ProductCard

**Role:** unidad del catálogo.

Fondo Blanco, `--radius-card`, contorno 1.5px Tinta, padding 12px, columna:

1. Imagen 1:1, `--radius-media`, fondo Amarillo Suave mientras carga, `object-fit: cover`. Badge opcional encima.
2. Nombre: `--text-product`, Tinta, máximo 2 líneas.
3. Descripción corta: `--text-small`, Grafito, máximo 2 líneas con `line-clamp`.
4. Precio: `--text-price`, Tinta, con `tnum`. Tres formas: `$ 12.000` · `Desde $ 8.500` ("Desde" en Nunito 600 14px Grafito) · `Precio a consultar` (Nunito 700 15px Grafito).
5. Acciones en fila: botón `amarillo` "Agregar" (ocupa el espacio) + botón ícono "Consultar" con logo de WhatsApp.

Toda la tarjeta (menos los botones) es un link a la página del producto. Hover: `--shadow-sello`. Sin otras sombras.

### Página de producto

Celular: galería arriba, información abajo. Escritorio: dos columnas 55/45. Galería con imagen principal 1:1 y miniaturas de 64px con contorno Tinta en la activa. Nombre en `--text-heading`, precio en `--text-price` 24px, chips de categorías (links), descripción en `--text-body` respetando saltos de línea, PostIt de cantidad mínima, **QuantityStepper**, botón `amarillo` "Agregar al carrito" y botón `whatsapp` "Consultar por WhatsApp", uno debajo del otro a todo el ancho en celular.

### QuantityStepper

Píldora de 44px, contorno 1.5px Tinta, fondo Blanco: botón "−", número (Nunito 800 16px, `tnum`, 40px de ancho), botón "+". El "−" se deshabilita al llegar a `minQuantity`. `aria-label` en cada botón ("Quitar una unidad", "Agregar una unidad").

### Cart Drawer

**Role:** panel del carrito.

Se desliza desde la derecha (250ms), 420px de ancho en escritorio, pantalla completa en celular. Fondo Papel, contorno izquierdo 1.5px Tinta, fondo detrás Tinta al 40%.

- **Encabezado:** "Tu pedido" en Kaushan Script 32px + cantidad de productos + botón cerrar.
- **Ítems:** fila con miniatura 64px (`--radius-media`), nombre, precio unitario, QuantityStepper chico, botón quitar (ícono). Debajo, link desplegable "Agregar detalle de personalización" que abre un textarea.
- **Datos:** campos "Tu nombre" (obligatorio) y "Comentarios" (opcional).
- **Resumen:** "Total estimado" en `--text-price` + nota en Lápiz 13px: "Los precios finales se confirman por WhatsApp". Si hay productos sin precio: "+ productos a consultar".
- **Pie fijo:** botón `whatsapp` "Confirmar pedido por WhatsApp" a todo el ancho.
- Se cierra con Escape y tocando afuera; atrapa el foco mientras está abierto.

### Inputs y textareas

Fondo Blanco, contorno 1.5px Tinta, `--radius-input`, 44px de alto, padding 12px 14px, Nunito 400 16px (16px evita el zoom automático en iPhone). Label arriba en Nunito 700 14px Tinta. Ayuda debajo en Lápiz 13px. Error: borde y texto `--color-error`, mensaje con ícono. Foco con `--focus-ring`.

### Aviso (Toast)

Píldora abajo al centro (celular) o abajo a la derecha (escritorio), fondo Tinta, texto Blanco Nunito 700 14px, ícono check en Amarillo, botón de acción opcional en Amarillo ("Ver carrito"). Dura 3 segundos. `role="status"`.

### Estado vacío

Garabato grande (bombita o corazón) + texto Caveat 28px Tinta ("Tu carrito está vacío… ¡por ahora!", "No encontramos eso, pero seguro lo podemos hacer") + botón `contorno` o `whatsapp`. Centrado, padding 48px.

### Esqueletos de carga (Skeleton)

Bloques con la misma forma que el contenido final (imagen 1:1, dos líneas de texto, píldora de precio) en Amarillo Suave, `--radius-media`, con una animación suave de opacidad (0.6 ↔ 1, 1.2s). Sin brillo deslizante.

### Hero

Banda Amarillo Suave de lado a lado (como "Cómo pedir"), sin radio, con el contenido centrado a 1200px; padding vertical 48px / 80px. Título `--text-display-lg` en Kaushan Script con una palabra en **Resaltador**, 2 o 3 **Garabatos** alrededor, subtítulo en `--text-body-lg` Grafito, botones `tinta` "Ver catálogo" y `contorno` "Escribinos por WhatsApp". A la derecha (escritorio) o debajo (celular), un **PostIt** rotado con "Ideas + Diseño + Impresión = Grandes proyectos ♡" y, debajo, una **Polaroid** (al lado del post-it entre 640 y 1023px). Los rayitos van pegados a la palabra resaltada, medidos en em, para que la sigan en cualquier ancho. Títulos, textos y foto salen de `settings`.

### Título de sección

Kaushan Script `--text-display-sm` Tinta + anotación opcional en Caveat a un costado ("los más pedidos ♡") + un garabato de rayitos o subrayado. Alineado a la izquierda.

### Cómo pedir

Banda Amarillo Suave con tres **PostIt** numerados (1 Elegí tus productos · 2 Armá tu pedido · 3 Confirmalo por WhatsApp), unidos por flechas curvas dibujadas. En celular, en columna.

### Footer

Fondo Tinta, texto Papel. Logo con texto Amarillo, lema, links a Instagram y WhatsApp (íconos de 24px en Papel), y una línea chica en Lápiz claro con el año. Padding 48px. Un garabato de corazón en Amarillo.

### Imagen para compartir (Open Graph)

1200 × 630, fondo Papel, logo grande a la izquierda, "Hacemos realidad tus ideas" con Resaltador, garabatos en las esquinas y un post-it. Para productos se usa la foto del producto.

---

## Panel de administración

Versión sobria del mismo sistema, pensada para trabajar rápido (también desde el celular).

- **Se mantiene:** paleta, Nunito, bordes Tinta, radios, botones, inputs, foco, toasts.
- **Se quita:** Kaushan Script, Caveat, garabatos, post-its, resaltador, rotaciones y sombra sello. El logo va chico solo en el menú.
- **Fondo:** Papel; contenido sobre tarjetas Blanco con `--border-suave` y `--radius-card`.
- **Menú:** lateral en escritorio (240px, fondo Blanco, ítem activo con fondo Amarillo Suave y barra izquierda Tinta de 3px); barra inferior fija con íconos y texto en celular.
- **Tablas:** encabezado Nunito 800 12px en mayúsculas Grafito, filas de 56px con divisor Borde Suave, miniatura 40px. En celular cada fila pasa a ser una tarjeta.
- **Interruptor (toggle):** 44 × 26px, apagado con fondo Borde Suave, encendido con fondo Tinta y círculo Amarillo.
- **Zona de carga de fotos:** borde 2px punteado Tinta, `--radius-card`, fondo Blanco, ícono y texto "Arrastrá las fotos o tocá para elegirlas"; al arrastrar, fondo Amarillo Suave.
- **Acciones destructivas:** botón `contorno` con texto y borde `--color-error`, siempre con diálogo de confirmación.

---

## Do's and Don'ts

### Do

- Usar amarillo y negro como **los únicos colores de marca**; todo lo demás es papel, blanco y grafito.
- Poner el amarillo debajo o detrás del texto Tinta (resaltador, botón Agregar, badges), o como texto sobre Tinta.
- Contornear con 1.5px Tinta todo lo que se puede tocar: botones, tarjetas, chips, inputs.
- Redondear botones, chips y buscador como píldora, y tarjetas a 20px.
- Usar Kaushan Script solo en el logo y en títulos cortos; Nunito para todo lo que hay que leer.
- Acompañar el hero y los títulos de sección con un resaltador o hasta 3 garabatos.
- Mostrar el precio en las tres formas definidas (precio, "Desde", "Precio a consultar") y aclarar siempre que el total es estimado.
- Generar los chips de categorías desde los datos; nunca escribir categorías fijas.
- Pensar primero en el celular: botones grandes, una mano, todo alcanzable con el pulgar.
- Dar a las fotos de producto un fondo Amarillo Suave mientras cargan y un formato 1:1 uniforme.

### Don't

- No usar texto amarillo sobre fondos claros.
- No usar una barra amarilla de lado a lado en el header (es la firma visual de Mercado Libre).
- No agregar azul, verde de WhatsApp, rojo decorativo ni ningún otro tono fuera de la paleta.
- No usar sombras difusas ni gradientes; la única sombra es la sombra sello.
- No usar Kaushan Script ni Caveat en precios, botones, formularios, descripciones ni en el panel.
- No poner más de un resaltador por título ni más de 3 garabatos por bloque.
- No rotar tarjetas de producto, botones ni textos que hay que leer; la rotación es solo para post-its, polaroids, badges y garabatos.
- No usar radios menores a 14px en tarjetas, imágenes e inputs, ni botones que no sean píldora.
- No quitar el foco visible ni bajar las áreas táctiles de 44px.

---

## Surfaces

| Level | Name             | Value     | Purpose                                                      |
| ----- | ---------------- | --------- | ------------------------------------------------------------ |
| 1     | Papel            | `#FBF7EF` | Fondo de la página y del panel del carrito                   |
| 2     | Blanco           | `#FFFFFF` | Tarjetas, inputs, buscador, botones de contorno              |
| 3     | Amarillo Suave   | `#FFF6D1` | Bandas de lado a lado (hero, "Cómo pedir"), fondo de imágenes |
| 4     | Amarillo Post-it | `#FFE680` | Post-its y badges                                            |
| 5     | Tinta            | `#1A1A1A` | Cinta de avisos, footer, botón principal, avisos             |

Ritmo de scroll en la home: Cinta (Tinta) → Hero (Amarillo Suave) → Destacados (Papel) → Cómo pedir (Amarillo Suave) → Catálogo (Papel) → Footer (Tinta).

## Imagery

- **Fotos de producto:** las protagonistas. Formato 1:1, producto centrado, fondo claro y liso (crema, blanco o madera clara), luz natural suave, sin texto encima. Mismo estilo en todo el catálogo. Se suben achicadas a 1600px y en WebP; las tarjetas usan la versión de 600px.
- **Ilustración:** solo garabatos de trazo Tinta y la bombita del logo. Nada de ilustraciones a todo color ni stock genérico.
- **Escenas de escritorio** (planta, taza, cuaderno con espiral, lapicera amarilla, como en las piezas de Instagram): se pueden usar como foto de fondo del hero o en la imagen Open Graph, nunca detrás del texto del catálogo.

## Layout

Página de scroll en bandas de lado a lado con el contenido centrado a 1200px. Arriba, siempre: cinta de avisos y header fijo. Lo decorativo (hero, títulos, "Cómo pedir") es suelto y asimétrico, con garabatos y post-its torcidos; el catálogo es una grilla prolija de tarjetas iguales. Esa tensión "collage arriba, orden abajo" es la identidad: el escritorio creativo que termina en un producto bien hecho.

## Animation Philosophy

Movimiento mínimo y con propósito:

- Cinta de avisos en bucle lento (≈40s por vuelta).
- Hover de tarjetas y botones: sombra sello en 150ms.
- Contador del carrito: rebote de 250ms al agregar.
- Panel del carrito: deslizamiento de 250ms.
- Esqueletos: pulso suave de opacidad.
- Entrada del hero (el momento propio de la marca): el **Resaltador** se pasa de izquierda a derecha sobre la palabra (600ms), el subrayado ondulado se dibuja como un trazo de fibra (700ms), el **PostIt** y después la **Polaroid** caen girados y se pegan (500ms), y subtítulo y botones aparecen con fade y 12px de subida, escalonados. El título no se anima: es lo primero que se lee.
- Al hacer scroll: títulos de sección, tarjetas de producto y pasos de "Cómo pedir" aparecen con fade y 12px de subida, atados al scroll (`animation-timeline: view()`). Sin soporte del navegador, se ven quietos.
- Hover de tarjeta: la foto hace zoom a 1.05 en 300ms, dentro de su marco.
- Chips: cambio de color en 150ms.
- Curva de las entradas: `cubic-bezier(0.16, 1, 0.3, 1)` (desacelera al llegar). Sin rebotes ni efectos elásticos.
- Toda animación arranca desde un estado inicial y termina en el estado normal: sin animación, la página se ve igual.
- Las entradas usan `animation-fill-mode: backwards`, nunca `both`: al terminar, la animación se suelta y el texto vuelve a dibujarse nítido (retenida, Chrome lo deja rasterizado y se ve borroso).
- Con `prefers-reduced-motion: reduce`, todo lo anterior se desactiva salvo cambios de opacidad instantáneos.

---

## Agent Prompt Guide

Quick Color Reference:

- text: #1A1A1A (Tinta) · secondary: #4A4740 (Grafito) · tertiary: #6F6A5F (Lápiz)
- background: #FBF7EF (Papel) · cards: #FFFFFF · bands: #FFF6D1 (Amarillo Suave)
- brand: #FFD43B (Amarillo Idea) · post-it: #FFE680
- border: 1.5px #1A1A1A en interactivos · 1px #E7E0D0 en divisores
- primary action: fondo #1A1A1A, texto #FFFFFF
- buy action: fondo #FFD43B, texto #1A1A1A, borde #1A1A1A

Example Component Prompts:

1. **ProductCard:** fondo #FFFFFF, radio 20px, borde 1.5px #1A1A1A, padding 12px. Imagen 1:1 con radio 14px y fondo #FFF6D1. Nombre Nunito 700 16px #1A1A1A en 2 líneas, descripción Nunito 400 14px #4A4740 en 2 líneas, precio Nunito 800 18px con tnum. Fila de acciones: botón píldora #FFD43B con texto #1A1A1A "Agregar" y botón circular de 44px #1A1A1A con logo de WhatsApp blanco. Hover: box-shadow 4px 4px 0 #1A1A1A y translate(-2px,-2px).
2. **Hero:** banda #FFF6D1 de lado a lado. Título Kaushan Script 56px (96px en escritorio) #1A1A1A, line-height 1.05, con la palabra "ideas" sobre un trazo de resaltador SVG #FFD43B rotado -2°. Rayitos y un corazón dibujados con trazo #1A1A1A de 2px alrededor. Subtítulo Nunito 18px #4A4740. Botones: píldora #1A1A1A con texto blanco "Ver catálogo" y píldora blanca con borde 1.5px #1A1A1A "Escribinos por WhatsApp". Post-it #FFE680 rotado 3° con "Ideas + Diseño + Impresión = Grandes proyectos ♡" en Caveat 700 22px.
3. **Cinta de avisos:** banda #1A1A1A de 32px, texto #FFD43B Nunito 800 12px mayúsculas 0.06em, mensajes separados por un corazón #FFD43B, desplazamiento continuo.
4. **Chips de categorías:** píldoras de 40px, Nunito 700 14px. Inactivo: fondo #FFFFFF, borde 1.5px #1A1A1A. Activo: fondo #1A1A1A, texto #FFD43B. Generados desde la lista de categorías, "Todos" primero.
5. **Cart Drawer:** panel derecho de 420px (pantalla completa en celular), fondo #FBF7EF, borde izquierdo 1.5px #1A1A1A. Título "Tu pedido" en Kaushan Script 32px. Ítems con miniatura 64px, stepper píldora y botón quitar. Campos Nombre y Comentarios. "Total estimado" en Nunito 800 20px y nota "Los precios finales se confirman por WhatsApp" en #6F6A5F 13px. Botón fijo abajo: píldora #1A1A1A, logo de WhatsApp blanco, "Confirmar pedido por WhatsApp".

## Gradient System

Sin gradientes. Todo es color plano, como papel y tinta. Es una regla dura.

---

## Quick Start

### Fuentes

```bash
npm install @fontsource/kaushan-script @fontsource/caveat @fontsource/nunito
```

```ts
import '@fontsource/kaushan-script/400.css'
import '@fontsource/caveat/600.css'
import '@fontsource/caveat/700.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
```

### CSS Custom Properties

```css
:root {
  /* Colors — marca */
  --color-tinta: #1a1a1a;
  --color-amarillo: #ffd43b;
  --color-postit: #ffe680;
  --color-amarillo-suave: #fff6d1;

  /* Colors — neutros */
  --color-papel: #fbf7ef;
  --color-blanco: #ffffff;
  --color-grafito: #4a4740;
  --color-lapiz: #6f6a5f;
  --color-borde: #e7e0d0;

  /* Colors — estados (solo formularios y panel) */
  --color-error: #c62828;
  --color-error-suave: #fdecea;

  /* Typography — Font Families */
  --font-display: 'Kaushan Script', 'Brush Script MT', cursive;
  --font-mano: 'Caveat', 'Comic Sans MS', cursive;
  --font-ui:
    'Nunito', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto,
    sans-serif;

  /* Typography — Scale (mobile) */
  --text-caption: 12px;
  --leading-caption: 1.5;
  --text-small: 14px;
  --leading-small: 1.5;
  --text-body: 16px;
  --leading-body: 1.6;
  --text-body-lg: 18px;
  --leading-body-lg: 1.6;
  --text-label: 12px;
  --tracking-label: 0.06em;
  --text-product: 16px;
  --leading-product: 1.3;
  --text-price: 18px;
  --leading-price: 1.2;
  --text-subheading: 22px;
  --leading-subheading: 1.3;
  --text-heading: 28px;
  --leading-heading: 1.15;
  --text-nota: 22px;
  --leading-nota: 1.2;
  --text-display-sm: 32px;
  --leading-display-sm: 1.15;
  --text-display: 48px;
  --leading-display: 1.1;
  --text-display-lg: 56px;
  --leading-display-lg: 1.05;

  /* Typography — Weights */
  --font-weight-regular: 400;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;
  --font-weight-extrabold: 800;

  /* Spacing */
  --spacing-4: 4px;
  --spacing-8: 8px;
  --spacing-12: 12px;
  --spacing-16: 16px;
  --spacing-20: 20px;
  --spacing-24: 24px;
  --spacing-32: 32px;
  --spacing-40: 40px;
  --spacing-48: 48px;
  --spacing-64: 64px;
  --spacing-96: 96px;

  /* Layout */
  --page-max-width: 1200px;
  --tap-target: 44px;

  /* Radius */
  --radius-pill: 9999px;
  --radius-card: 20px;
  --radius-media: 14px;
  --radius-input: 14px;
  --radius-postit: 4px;
  --radius-section: 32px;

  /* Borders */
  --border-tinta: 1.5px solid #1a1a1a;
  --border-suave: 1px solid #e7e0d0;

  /* Shadows (solo estas dos) */
  --shadow-sello: 4px 4px 0 #1a1a1a;
  --shadow-postit: 3px 3px 0 rgba(26, 26, 26, 0.15);

  /* Focus */
  --focus-ring: 0 0 0 5px #1a1a1a;
}

@media (min-width: 1024px) {
  :root {
    --text-product: 18px;
    --text-price: 20px;
    --text-heading: 40px;
    --text-nota: 28px;
    --text-display-sm: 40px;
    --text-display: 72px;
    --text-display-lg: 96px;
  }
}

:focus-visible {
  outline: 3px solid var(--color-amarillo);
  outline-offset: 2px;
  box-shadow: var(--focus-ring);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Tailwind v4

```css
@import 'tailwindcss';

@theme {
  /* Colors */
  --color-tinta: #1a1a1a;
  --color-amarillo: #ffd43b;
  --color-postit: #ffe680;
  --color-amarillo-suave: #fff6d1;
  --color-papel: #fbf7ef;
  --color-blanco: #ffffff;
  --color-grafito: #4a4740;
  --color-lapiz: #6f6a5f;
  --color-borde: #e7e0d0;
  --color-error: #c62828;
  --color-error-suave: #fdecea;

  /* Fonts */
  --font-display: 'Kaushan Script', 'Brush Script MT', cursive;
  --font-mano: 'Caveat', 'Comic Sans MS', cursive;
  --font-ui:
    'Nunito', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto,
    sans-serif;

  /* Type scale */
  --text-caption: 12px;
  --text-caption--line-height: 1.5;
  --text-small: 14px;
  --text-small--line-height: 1.5;
  --text-body: 16px;
  --text-body--line-height: 1.6;
  --text-body-lg: 18px;
  --text-body-lg--line-height: 1.6;
  --text-subheading: 22px;
  --text-subheading--line-height: 1.3;
  --text-heading: 28px;
  --text-heading--line-height: 1.15;
  --text-nota: 22px;
  --text-nota--line-height: 1.2;
  --text-display-sm: 32px;
  --text-display-sm--line-height: 1.15;
  --text-display: 48px;
  --text-display--line-height: 1.1;
  --text-display-lg: 56px;
  --text-display-lg--line-height: 1.05;

  /* Radius */
  --radius-pill: 9999px;
  --radius-card: 20px;
  --radius-media: 14px;
  --radius-input: 14px;
  --radius-postit: 4px;
  --radius-section: 32px;

  /* Shadows */
  --shadow-sello: 4px 4px 0 #1a1a1a;
  --shadow-postit: 3px 3px 0 rgba(26, 26, 26, 0.15);

  /* Layout */
  --container-page: 1200px;
}

@layer base {
  html {
    background: var(--color-papel);
    color: var(--color-tinta);
    font-family: var(--font-ui);
  }
}
```

Los tamaños de escritorio (`lg:`) se aplican con las clases de Tailwind de cada componente, por ejemplo `text-display-lg lg:text-[96px]`, o redefiniendo las variables dentro de `@media (min-width: 1024px)` como en el bloque CSS de arriba.
