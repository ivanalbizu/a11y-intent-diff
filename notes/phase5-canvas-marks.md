# Fase 5: marcar discrepancias en el canvas

Diseño en [plan.md](../specs/plan.md), «Fase 5: marcar discrepancias en el canvas». Tareas en [tasks.md](../specs/tasks.md), fase 5.

## Subtarea 1: `npm run marks` (2026-12-19)

`core/marks.ts`, que se ejecuta con `npm run marks -- --ref <rama>`, lee `report/*.md` e `intent/*.json` de la rama con `git show` y escribe `marks/<rama>.json` (`a11y-diff-marks/1`, carpeta en `.gitignore`). No usa Figma ni red.

### Lo aprendido

- **«Resumen» cuenta causas, no filas.** En Dialog, la causa 1 tiene dos filas: 1a (Media) y 1b (Alta). El resumen dice 10 discrepancias (2 Alta · 4 Media · 4 Baja) y la tabla tiene 11 filas. Por eso la comprobación agrupa las filas por el número del `#` y da a cada causa la severidad más alta de sus filas. Así cuadran las cuatro cifras.
- **El JSON copia filas, no causas.** Cada fila tiene su story, su real y su severidad, y fundirlas sería decidir algo (J). En `phase4b-verify` salen 19 causas en 20 filas, 2 huecos, 1 candidata y 1 J pendiente. Decidido el 2026-12-19: una tarjeta por fila. Dialog queda con 11 tarjetas y el total con 23. El plan tenía 10 y 22, porque se contó por causas.
- **Sin comillas invertidas en ningún campo** (decidido el 2026-12-19). En el canvas se verían tal cual: `` `button «Cancel»` `` queda como button «Cancel». El plan solo las quitaba de la evidencia.
- **La comprobación estricta detecta informes de otro formato.** Los informes de `main` (fase 4) escriben «Ninguna. …» en «Candidatas», y el formato fijado después pide «Ninguno». `npm run marks -- --ref main` falla con 3 problemas y no escribe nada. `phase4b-measure` y `phase4b-verify` pasan.
- **Evidencia corta:** el recorte respeta las palabras, así que a veces se queda bastante por debajo de 140. Dialog #2 queda en 119, porque la palabra siguiente era larga. El máximo en `phase4b-verify` es 137.
- **Seguridad del argumento:** la rama solo admite `[A-Za-z0-9._/-]`, no puede empezar por `-` y se pasa a `git` con `execFile` (sin shell). Si la rama no existe, el error lo dice.

## Subtarea 2: revisar la salida de `marks` (2026-12-19)

`marks/phase4b-verify.json` (`32772fd`): 23 filas (20 discrepancias en 19 causas, 2 huecos y 1 candidata) y 1 J pendiente, como en la previsión del plan.

### Determinista (D)

- **Campo a campo, con un script aparte** (fuera del repo). Busca cada fila por `| <#> |` en el texto del informe, sin el parser de `marks`. Los 23 campos son iguales al informe sin comillas invertidas. Los ids y su orden coinciden con las tablas, y el frame, el archivo y el componente, con `intent/`. También coinciden la cabecera («Generado», «Resumen», sin datos, cumplen y no aplican) y el J pendiente. No queda ninguna comilla invertida.
- **Evidencia:** 13 de 23 se recortan. Ninguna pasa de 140 caracteres (máximo 137), todas son un prefijo del original y ninguna corta una palabra.
- **Informe alterado:** se hicieron commits sueltos con `git commit-tree`, sin rama y sin tocar el árbol de trabajo, cada uno con un `report/dialog.md` cambiado. Los cuatro fallan con `exit 1` y no escriben nada. `marks/phase4b-verify.json` conserva el mismo hash.
  - Una fila menos (#9): causas 9 frente a 10, Baja 3 frente a 4.
  - Severidad cambiada (#7 de Baja a Media, el total sigue igual): Media 5 frente a 4, Baja 3 frente a 4. Esto solo lo detecta la comprobación por severidad.
  - `#` repetido (#10 → 9): «el # «9» se repite».
  - Una columna de más (#8): «fila «8» con 10 columnas».
- La regla de la severidad más alta por causa la pone a prueba el propio Dialog (1a Media + 1b Alta = causa Alta): sin esa regla, el conteo no cuadraría.

### Juicio (J): ¿la evidencia corta conserva lo que decide?

- En las 13 recortadas se mantiene el dato D principal (lo que dice `compare` o axe). Se pierden sobre todo los motivos del nivel («Nivel J…») y las causas en `docs-show`.
- **Dos tarjetas pierden un fragmento importante, pero la tarjeta lo sigue diciendo:**
  - tabs #1 pierde la respuesta de `get_reality` (Enter activa) y la evidencia termina en la pregunta. La respuesta está en Severidad: «Media · M2: Enter activa la pestaña enfocada».
  - dialog #2 pierde «Cancel no tiene onPress». Real dice «solo cierra button «Refund»».
- **Defectos menores:**
  - Tres evidencias terminan en una etiqueta colgando: dialog #2 «docs-show: en esa story <Button…», dialog #10 «docs-show…» y tabs #2 «Nivel J…».
  - Una termina en «.…»: dialog #8.
- **Recortar siempre al final de una frase no compensa** (simulado, sin aplicar). Quita las etiquetas colgando, pero pierde datos: dialog #5 se queda sin `elementType="h2"`, input-field #2 sin la violación de axe y C1 baja a 91 caracteres.

### Ajuste del recorte (decidido y aplicado el 2026-12-19)

- **Regla:** si el último trozo de frase (después de «. » o «; ») tiene menos de 30 caracteres, se quita, y delante de «…» no queda puntuación.
- **Cambian 4 de 23 evidencias y nada más del JSON:**
  - dialog #8 ya no acaba en «.…».
  - dialog #10 y tabs #2 pierden «docs-show…» y «Nivel J…».
  - input-field #1 pierde «la story solo le…».
- **Lo que no arregla:** dialog #2 sigue acabando en «docs-show: en esa story <Button…». Ese trozo tiene 31 caracteres. Al proponer el ajuste se dijo que arreglaba las cuatro terminaciones colgando, y no era así. Con 32 se quitaría también este, pero sería ajustar el umbral a un caso, y no se cambió.

## Subtarea 3: `figma-marks/` en solo lectura (2026-12-19)

Plugin aparte del exportador (`a11y-diff-marks`, id `a11y-diff-marks-dev`). El manifest no tiene red (`allowedDomains: ["none"]`) y usa la API privada para leer `figma.fileKey`. Carga `marks/<rama>.json` con un selector de archivo, o pegando el JSON. Por cada componente comprueba la forma del JSON, el archivo (`fileKey` frente a `figma.file`), el frame (id, tipo y nombre), la página activa y que el frame sea de primer nivel. Después enseña el anuncio: capas nuevas con sus nombres, posición y capas `a11y-diff/<c>` que quitaría antes. No escribe nada.

### Cómo se comprobó sin Figma

- **`code.js` con un `figma` falso** (script en el scratchpad, fuera del repo). Cualquier escritura en un nodo lanza un error y no hay funciones `create*`. Se probaron 9 casos sin ningún intento de escritura:
  - Todo correcto: Button 7 capas (2 discrepancias, 2 huecos y 1 candidata), Dialog 13, Input field 5 y Tabs 6. Dialog va en x = borde derecho más lejano entre el frame y sus dos hermanas + 80.
  - Otro archivo y `fileKey` ilegible: se niega en los cuatro componentes.
  - Otra página activa: «abre esa página».
  - Frame renombrado: se niega solo en ese componente.
  - Frame dentro de una sección: la columna va a la sección.
  - Marcas previas: cuenta 3 (el contenedor y sus descendientes con prefijo) y no confunde `a11y-diff/dialogo` con `a11y-diff/dialog`.
  - JSON de otro formato y componente sin frame: error claro.
- **`ui.html` en Chromium sin interfaz** (Playwright). El selector de archivo envía el JSON (`check`), el anuncio se pinta («4 de 4 listos… No se ha escrito nada») y un JSON mal pegado o un error se muestran en el estado. axe 4.14.1 detectó que faltaba un `<main>` (landmark-one-main, region). Se añadió y ahora no hay violaciones.
- **grep de llamadas que modifican el documento** en `code.js` (`create*`, `appendChild`, `remove()`, asignaciones a `name`, `x`, `y`, `characters`, `loadFontAsync`…): ninguna.

### Lo aprendido

- **Las hermanas se buscan por nombre**, como en el exportador. Si el frame está renombrado o dentro de una sección y sus hermanas no, la posición solo tiene en cuenta el frame. El anuncio dice qué hermanas usó.
- **«Capas que quitaría» cuenta solo los nodos con prefijo.** Un texto sin prefijo dentro de una tarjeta se va con ella, pero no entra en la cuenta. Esto coincide con el recuento del plan («cuenta los nodos con el prefijo»). En la subtarea 5 hay que decidir si los textos de las tarjetas llevan prefijo, porque eso cambia el recuento.
- **La subtarea 4 necesita Windows.** En Linux no hay app de escritorio que importe un plugin desde su manifest (fase 3). Hay que copiar `figma-marks/` y `marks/phase4b-verify.json` a la partición compartida (`/mnt/Datos`), como se hizo con el exportador.

## Subtarea 4: el anuncio en Figma (2026-12-21)

En Windows, con la app de escritorio: plugin importado desde `D:\figma-marks\manifest.json` y `D:\marks\phase4b-verify.json` cargado con el selector. Seis capturas (no versionadas, en la partición compartida).

### Qué se vio

- **«4 de 4 componentes listos para anunciar. No se ha escrito nada.»** La clave del archivo coincide con la de la intención (`FMe5iWslxSfRnhgJNjcCXw`) y la página activa es `A11y intent`.
- **Dialog:** frame `3014:276`, 13 capas (contenedor + cabecera + 11 tarjetas, de `#1a` a `#10`), x=2827, y=0, hermanas usadas: el frame, `Dialog | Accessibility Layer | Web` y `Dialog | A11y intent`. Nada que quitar.
- **Los demás:** Button 7 capas en x=1519, y=0; Input field 5 en x=2014, y=927; Tabs 6 en x=2347, y=927. Input field y Tabs no tienen capa Include, solo el texto `| A11y intent`.
- **Panel de capas:** ninguna capa `a11y-diff/`. Los nombres de capa coinciden con los de la fase 3.

### Lo aprendido

- **La regla de posición mira solo al propio componente, y en este lienzo no basta.** Las columnas de Input field (2014–2374) y Tabs (2347–2707) se solapan 27 px a la misma altura, y la de Input field cae encima del grupo de Tabs, cuyo borde derecho está en 2267. Por lo que se ve en la captura de la fase 3, la de Button (1519–1879) probablemente tapa el frame de Dialog. No rompe el principio 8 (no toca nada sin prefijo), pero la comprobación visual (punto 5) fallaría. Hace falta decidir la regla antes de escribir (subtarea 5).
- **Errata del anuncio:** «1 candidatas» (Button). El plural tiene que depender del número; se corrige en la subtarea 5.
- **Decidido el 2026-12-21:** las columnas van en una franja a la derecha de todo el lienzo, con un hueco por componente (plan.md, b, «Franja de marcas»). Coste aceptado: Button queda lejos de su frame; su cabecera dice a qué frame corresponde. Se aplica en la subtarea 5.
