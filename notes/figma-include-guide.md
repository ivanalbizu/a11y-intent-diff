# Manual: anotar la intención en Figma con Include

Guía paso a paso para quien empieza con Figma. Recoge lo que hicimos en la fase 1 con el Dialog y sirve para repetirlo con cualquier componente.

## 1. Cinco palabras de Figma

| Palabra | Qué es | Cómo se reconoce |
| --- | --- | --- |
| **Página** | Una hoja del archivo. Se cambia en el panel **Pages**, arriba a la izquierda | Nombre en la lista de Pages |
| **Frame** | Un marco o «lienzo» dentro de la página. Include solo trabaja sobre frames | Icono `#` en Layers |
| **Componente** | El original de un elemento de SDS (Button, Dialog…). Vive en su página | Icono de cuatro rombos ❖, morado |
| **Instancia** | Una copia de un componente que pones en tu frame. Se puede cambiar su texto sin tocar el original | Icono de un rombo ◇, morado |
| **Capa** | Cada elemento del archivo. Todas se ven, unas dentro de otras, en el panel **Layers** (a la izquierda) | Filas con sangría en Layers |

## 2. Reglas de seguridad

- **`Ctrl+Z` deshace** el último cambio. Úsalo sin miedo si algo se mueve o cambia sin querer.
- **No pulses números con algo seleccionado.** En Figma, `1`…`9` y `0` cambian la opacidad de lo seleccionado (1 = 10 %, 0 = 100 %). Si pasa, `Ctrl+Z`.
- **Para moverte por el canvas, usa la rueda del ratón**, no arrastres: arrastrar puede mover capas.
- **Selecciona desde Layers, no desde el canvas.** Es más preciso: un clic en la fila exacta.
- **No muevas el archivo a un equipo.** Si Figma pregunta «Want to get ideas from teammates? Move file», pulsa **Cancel**.
- **Trabaja solo en tu copia** de SDS: «Simple Design System (Community)», en Drafts.

## 3. Dónde está cada componente

Enlaces directos a los componentes en la copia de este proyecto. Abren la página correcta con el componente seleccionado, pero solo le funcionan a quien tenga acceso a ese archivo. En otra copia, busca el componente por su página:

| Componente | Página | Enlace |
| --- | --- | --- |
| Button | Buttons | `https://www.figma.com/design/FMe5iWsIxSfRnhgJNjcCXw/?node-id=4185-3778` |
| Input field | Inputs | `https://www.figma.com/design/FMe5iWsIxSfRnhgJNjcCXw/?node-id=2136-2263` |
| Dialog | Dialog | `https://www.figma.com/design/FMe5iWsIxSfRnhgJNjcCXw/?node-id=192-31534` |
| Tabs | Tabs | `https://www.figma.com/design/FMe5iWsIxSfRnhgJNjcCXw/?node-id=3729-13362` |

Las páginas de componentes son documentación de SDS: **no se anotan ahí**. Se anota en una página propia (sección 4).

## 4. Preparar el sitio para anotar

Se hace una vez por componente. La página `A11y intent` ya existe; si no, créala en el paso 1.

**4.1 Crear la página (solo la primera vez)**
1. En el panel izquierdo, junto a **Pages**, pulsa **+**.
2. Escribe `A11y intent` y pulsa Enter.

**4.2 Crear un frame para el componente**
1. Ve a la página `A11y intent`.
2. Pulsa `F` (herramienta Frame; también es el icono `#` de la barra inferior).
3. Haz clic en una zona vacía del canvas y **arrastra** en diagonal para dibujar un rectángulo. Que no se solape con otros frames.
4. Si el componente es grande (el Dialog mide 1200 × 768), ajusta el tamaño: en el panel derecho, en **Dimensions**, escribe **W** y **H** y pulsa Enter (para el Dialog, 1300 y 800).
5. En **Layers**, haz doble clic en «Frame 1» (o el nombre que tenga), escribe el nombre del componente (`Dialog`) y pulsa Enter.

**4.3 Meter el componente dentro**
1. En la barra vertical izquierda, pulsa **Assets** (icono ⊕).
2. Escribe el nombre del componente en el buscador.
3. Arrastra el componente **exacto** (por ejemplo «Dialog», no «Dialog Body») **dentro** del frame.
4. Vuelve a **File** (icono de arriba de esa barra) para ver las capas.
5. Comprueba en Layers que la instancia (◇) cuelga del frame (`#`), con sangría.

**4.4 Cambiar un texto de la instancia (valores de instancia)**

Por ejemplo, poner el título del diálogo a «Refund»:
1. En el canvas, **doble clic** sobre el texto. Repite el doble clic hasta ver el cursor parpadeando (hacen falta 2 o 3: primero se entra en la instancia y después en el texto).
2. `Ctrl+A` para seleccionar todo el texto y escribe el nuevo.
3. `Escape` dos veces para salir.

## 5. Anotar con Include

**5.1 Abrir Include sobre el frame**
1. En **Layers**, haz clic en la fila del **frame** (icono `#`), no en la instancia de dentro.
2. Pulsa `Ctrl+K`, escribe `Include` y pulsa Enter.
3. Elige **web**.
4. Debe decir «"Nombre" selected». Pulsa **Run checker**.

Si dice «Select a web Frame to start», no tienes un frame seleccionado (quizá es un componente o una instancia): vuelve al paso 1.

**Mientras Include está abierto puedes seguir haciendo clic en Layers.** No lo cierres entre pasos: perderías el punto en el que estás.

**5.2 La lista de categorías**

A la izquierda de Include hay una lista. Lo que nos sirve y lo que no:

| Categoría | ¿La usamos? | Para qué |
| --- | --- | --- |
| Landmarks | Solo si el componente es una región (cabecera, navegación…) | Si no lo es, marca **no landmarks** |
| **Headings** | Sí | Nivel de los títulos (h1–h6) |
| **Reading & focus order** | Sí | Orden de foco con `Tab` (**tab stops**) y grupos con flechas (**arrow keys**) |
| Alternative text | Quizá | Texto alternativo de imágenes; sin probar para botones de solo icono |
| Contrast, Color, Text resizing, Responsive reflow, Touch target, Complex gestures | No en la fase 1 | Fuera de la intención que decidimos |

**Lo que Include no puede guardar** (nombre accesible y su origen, estados, teclas, descripción enlazada, `autocomplete`, activación de Tabs) se queda en [la ficha de anotación](phase1-annotation-sheet.md).

**5.3 Marcar un encabezado (Headings)**
1. Pulsa **Headings** en la lista.
2. En **Layers**, haz clic en la capa de **texto** del título (icono `T`).
3. En Include, pulsa el nivel (por ejemplo **H3**).
4. Debe aparecer una fila con el texto y su nivel (por ejemplo «Refund — H3»).
5. Pulsa **Save and continue**.

**5.4 Marcar el orden de foco (Reading & focus order)**
1. Pulsa **Reading & focus order**. Ignora las flechas de «Reading order» si no decidiste el orden de lectura.
2. Activa el interruptor **Keyboard focus order**.
3. Para cada elemento, **en el orden en que Tab debe recorrerlos**:
   1. pulsa **tab stops**. Include crea una marca con el siguiente número (1, 2, 3…) en la esquina superior izquierda del frame, o debajo de la anterior, y la deja seleccionada;
   2. **arrastra la marca** hasta que su **centro** quede sobre el elemento. Include no enlaza la marca con la capa seleccionada en Layers: solo su posición dice a qué apunta, y el plugin de exportación usa el centro. En un campo de formulario, céntrala sobre la etiqueta, no sobre la caja.
4. Si sobra una marca, pulsa el **—** de su fila en Include para quitarla.
5. Pulsa **Save and continue**.

Para grupos que se recorren con flechas (como Tabs), en el paso 4 usa **arrow keys** en lugar de **tab stops**.

**5.5 Cómo saber que se ha guardado**
- En la lista de Include, la categoría aparece con ✓ y un porcentaje.
- En **Layers** aparece una capa `Nombre | Accessibility Layer | Web` junto a tu frame, con dentro `Headings Layer`, `Focus order Layer`, etc.
- Las capas de pasos ya cerrados salen **en gris (ocultas)**: es normal, Include las oculta.
- Puede aparecer un momento una capa `cursor-focus-node`: es auxiliar de Include y desaparece sola.

## 6. Estado actual (2026-12-16, fase 3 en curso)

| Frame en `A11y intent` | Anotado en Include | Resto de la intención |
| --- | --- | --- |
| `Button` | Nada (no hay categoría que encaje) | Capa `Button \| A11y intent` (fase 3) |
| `Dialog` (título «Refund», botones Refund y Cancel, campo Amount en el Slot) | Headings: «Refund» H3. Foco: Amount → Refund → Cancel → Cerrar (rehecho el 2026-12-16, con las marcas sobre sus elementos) | Capa `Dialog \| A11y intent` (fase 3) |
| `Input field` (frame con la instancia Input Field, creado en la fase 3) | Nada (nada encaja) | Capa `Input field \| A11y intent` (fase 3) |
| `Tabs` (frame con la instancia Tabs, creado en la fase 3) | Nada; aplazado hasta que haga falta (cabría **arrow keys**) | Capa `Tabs \| A11y intent` (fase 3) |

## 7. Si algo sale mal

| Síntoma | Qué hacer |
| --- | --- |
| Algo se ha movido o ha cambiado | `Ctrl+Z` |
| Un clic o doble clic sobre el diseño no selecciona nada (o selecciona una capa de Include) | La capa `… \| Accessibility Layer \| Web` está encima y se lleva los clics. Selecciona desde **Layers**. Para cambiar un texto de una instancia, usa su propiedad (por ejemplo **Label**) en el panel derecho |
| Un elemento se ha vuelto casi transparente | Pulsaste un número con algo seleccionado: `Ctrl+Z` |
| Include dice «Select a web Frame to start» | Selecciona en Layers la fila del frame (`#`) |
| No encuentras tu frame | Ve a la página `A11y intent` y busca su nombre en Layers |
| No ves las marcas de Include en el canvas | Están en capas ocultas dentro de `… \| Accessibility Layer \| Web`; Include las muestra al volver a ese paso |
