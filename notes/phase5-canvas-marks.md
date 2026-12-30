# Fase 5: marcar discrepancias en el canvas

Diseño en [plan.md](../specs/plan.md), «Fase 5: marcar discrepancias en el canvas». Tareas en [tasks.md](../specs/tasks.md), fase 5.

Las ramas `phase4b-measure` y `phase4b-verify` solo existen en local, así que `npm run marks -- --ref phase4b-verify` no funciona en otro clon. Los informes de la segunda (commit `32772fd`) son los de [report/seeded-bugs-2/](../report/seeded-bugs-2/README.md).

## Subtarea 1: `npm run marks` (2026-12-19)

`core/marks.ts`, que se ejecuta con `npm run marks -- --ref <rama>`, lee `report/*.md` e `intent/*.json` de la rama con `git show` y escribe `marks/<rama>.json` (`a11y-diff-marks/1`, carpeta en `.gitignore`). No usa Figma ni red.

### Lo aprendido

- **«Resumen» cuenta causas, no filas.** En Dialog, la causa 1 tiene dos filas: 1a (Media) y 1b (Alta). El resumen dice 10 discrepancias (2 Alta · 4 Media · 4 Baja) y la tabla tiene 11 filas. Por eso la comprobación agrupa las filas por el número del `#` y da a cada causa la severidad más alta de sus filas. Así cuadran las cuatro cifras.
- **El JSON copia filas, no causas.** Cada fila tiene su story, su real y su severidad, y fundirlas sería decidir algo (J). En `phase4b-verify` salen 19 causas en 20 filas, 2 huecos, 1 candidata y 1 J pendiente. Decidido el 2026-12-19: una tarjeta por fila. Dialog queda con 11 tarjetas y el total con 23. El plan tenía 10 y 22, porque se contó por causas.
- **Sin comillas invertidas en ningún campo** (decidido el 2026-12-19). En el canvas se verían tal cual: `` `button «Cancel»` `` queda como button «Cancel». El plan solo las quitaba de la evidencia.
- **La comprobación estricta detecta informes de otro formato.** Los informes que tenía `main` (fase 4) escribían «Ninguna. …» en «Candidatas», y el formato fijado después pide «Ninguno». `npm run marks -- --ref main` fallaba con 3 problemas y no escribía nada. `phase4b-measure` y `phase4b-verify` pasan, y `main` también desde el 2026-12-30, con los informes nuevos de la fase 6.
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
- **La subtarea 4 necesita Windows.** En Linux no hay app de escritorio que importe un plugin desde su manifest (fase 3). Hay que copiar `figma-marks/` y `marks/phase4b-verify.json` a la partición de Windows, como se hizo con el exportador.

## Subtarea 4: el anuncio en Figma (2026-12-21)

En Windows, con la app de escritorio: plugin importado desde `figma-marks/manifest.json` y `marks/phase4b-verify.json` cargado con el selector, los dos copiados a la partición de Windows. Seis capturas (no versionadas, en la partición compartida).

### Qué se vio

- **«4 de 4 componentes listos para anunciar. No se ha escrito nada.»** La clave del archivo coincide con la de la intención (`FMe5iWsIxSfRnhgJNjcCXw`) y la página activa es `A11y intent`.
- **Dialog:** frame `3014:276`, 13 capas (contenedor + cabecera + 11 tarjetas, de `#1a` a `#10`), x=2827, y=0, hermanas usadas: el frame, `Dialog | Accessibility Layer | Web` y `Dialog | A11y intent`. Nada que quitar.
- **Los demás:** Button 7 capas en x=1519, y=0; Input field 5 en x=2014, y=927; Tabs 6 en x=2347, y=927. Input field y Tabs no tienen capa Include, solo el texto `| A11y intent`.
- **Panel de capas:** ninguna capa `a11y-diff/`. Los nombres de capa coinciden con los de la fase 3.

### Lo aprendido

- **La regla de posición mira solo al propio componente, y en este lienzo no basta.** Las columnas de Input field (2014–2374) y Tabs (2347–2707) se solapan 27 px a la misma altura, y la de Input field cae encima del grupo de Tabs, cuyo borde derecho está en 2267. Por lo que se ve en la captura de la fase 3, la de Button (1519–1879) probablemente tapa el frame de Dialog. No rompe el principio 8 (no toca nada sin prefijo), pero la comprobación visual (punto 5) fallaría. Hace falta decidir la regla antes de escribir (subtarea 5).
- **Errata del anuncio:** «1 candidatas» (Button). El plural tiene que depender del número; se corrige en la subtarea 5.
- **Decidido el 2026-12-21:** las columnas van en una franja a la derecha de todo el lienzo, con un puesto por componente (plan.md, b, «Franja de marcas»). Coste aceptado: Button queda lejos de su frame; su cabecera dice a qué frame corresponde. Se aplica en la subtarea 5.

## Subtarea 5: borrar y escribir (2026-12-21)

`figma-marks/` ya escribe y borra. Lo hace siempre con un botón y después de un anuncio. En Figma todavía no se ha escrito nada: eso es la subtarea 6.

### Qué hace

- **«Escribir <Componente>»** vuelve a comprobar todo y compara con lo anunciado (x, y, capas, nodos y lo que quitaría). Si algo ha cambiado, no escribe.
  - Carga Inter Regular y Bold antes de tocar nada.
  - Quita la columna anterior del componente.
  - Crea el contenedor, la cabecera y las tarjetas, cada una con su texto. Todo lleva el prefijo (`a11y-diff/dialog/#1a/texto`).
  - Al final cuenta los nodos y compara la huella.
- **«Borrar marcas…»** primero anuncia cuántos nodos hay y qué contenedores quitaría. Solo borra al pulsar «Borrar N nodos», y solo si siguen siendo N. Después vuelve a contar.
- **Huella:** toda la página salvo las marcas, resumida en un hash. Es un solo valor que debe ser el mismo antes de escribir, después de escribir y después de borrar (punto 2 de «Cómo se comprueba»).
- **Franja:** el anuncio dice el puesto («puesto 1 de 4, borde 2747 + 80»). También comprueba que la columna no se cruza con nada sin prefijo. No se llama «hueco» porque en los informes un hueco es una fila H.
- **Tarjetas:**
  - La primera línea va en negrita: `#1a · Media · M1: … · componente`. Huecos: `H1 · Hueco · sin severidad`. Candidatas: `C1 · Candidata (J) · sin intención`, con «Severidad si se confirma» y la pregunta abierta.
  - Colores: Alta `#FDE0DE`, Media `#FFE6C7`, Baja `#FFF4BF`, hueco `#EBEBEB`, y candidata blanca con borde discontinuo. El texto es `#1A1A1A`, con un contraste de 14:1 o más en todos los fondos.
  - La cabecera lleva el informe, la rama y el commit, `sds/`, «Resumen», «Sin datos», «Cumple» y «No aplica», los J pendientes completos y la leyenda D/J.

### Cómo se comprobó sin Figma

- **Figma simulado, 47 casos y todos bien.** Cualquier asignación, `remove()`, `resize` o traslado sobre un nodo que ya existía cuenta como violación. También reproduce reglas de Figma que dependen del orden: una fuente sin cargar o «FILL» fuera de auto layout dan error.
  - **Anuncio:** Dialog 2827,0 · Tabs 3267,927 · Input field 3707,927 · Button 4147,0.
  - **Escribir:**
    - Dialog da 25 de 25 nodos (13 frames y 12 textos), en el orden del informe.
    - Reescribirlo quita 25 y vuelve a escribir 25.
    - Los cuatro componentes suman 58 nodos (25 + 13 + 9 + 11), cada uno en su puesto.
  - **Borrar:** quita los 58 y quedan 0. La huella final es igual a la de antes de la primera escritura. Ninguna violación en todo el ciclo.
  - **No escribe nada si:**
    - el archivo es otro o no se lee su clave;
    - el frame está en otra página;
    - el anuncio está viejo (otra x u otro número de capas que quitar) o no hay anuncio;
    - falta la fuente;
    - se pide borrar un número distinto del anunciado.
  - **Fallo a mitad** (al crear un texto, o al meterlo en su tarjeta): no queda nada. Este segundo caso falló antes del arreglo, porque `a11y-diff/dialog/#1b/texto` se quedaba suelto en la página.
  - **Sección:** la columna va dentro de la sección.
  - **Frame renombrado:** solo falla ese componente, y los puestos de los demás no se mueven.
  - **Marca dentro de un componente:** se cuenta y se avisa, pero no se toca.
- **La ventana en Chromium, conectada al plugin simulado: 15 casos y todos bien.** Se cargó el JSON, se escribió Dialog, se contó, se borró y se volvió a contar sin marcas. axe no encontró violaciones ni con el anuncio ni con el anuncio de borrar. El foco va al resultado.
- **grep:** `createFrame`, `createText`, `appendChild`, `resize`, `setRangeFontName` y `remove()` solo aparecen en el bloque `WRITES` (líneas 325–381). Las asignaciones son solo a `f.` y `t.`, los nodos recién creados. `remove()` solo está en `removeMark`, que se niega sin el prefijo.

### Lo aprendido

- **Un nodo nuevo nace en la página activa.** `createFrame` y `createText` lo meten en `figma.currentPage` hasta que `appendChild` lo mueve. Si algo falla entre esos dos pasos, quitar la columna no basta: hay que buscar también nodos sueltos con el prefijo en la página.
- **Escribir lo anunciado, no lo que toque en ese momento.** La ventana manda junto a la orden lo que anunció. El plugin lo recalcula y, si no coincide, no escribe. Así lo que Claude repite en el chat es lo que se escribe.
- **El estado tiene que decir el resultado.** Después de escribir o borrar, la nueva comprobación pisaba el estado con «4 de 4 listos». El resultado queda ahora en el estado y en un recuadro que recibe el foco.
- **Una respuesta no debe llamarse como la petición.** En Figma, la ventana y el plugin usan dos canales distintos. En la prueba de punta a punta comparten `window`, y `count` en los dos sentidos creaba un bucle. La respuesta pasa a llamarse `counted`.
- **`ui.html` es ahora un documento completo** (`<html lang="es">` y `<title>`), para que un lector de pantalla lo pronuncie en español. axe lo marcaba (html-has-lang, document-title).
- **Lo que el simulado no puede decir:** la altura real del auto layout, si Inter está disponible en la app de Windows y cómo se ven las tarjetas en el lienzo. Eso lo dirá la subtarea 6.

## Subtarea 6: primera escritura, Dialog (2026-12-29)

En Windows, con la app de escritorio y el plugin del commit `58da707`. El plugin y el JSON de la partición compartida son iguales a los del repo, byte a byte. El anuncio estaba en el chat desde el 2026-12-21 y la ventana mostró la misma frase. Doce capturas y `notas.txt` (no versionadas, en la partición compartida).

### Qué se vio

| Paso | Nodos `a11y-diff/` | Huella de la página sin marcas |
| --- | --- | --- |
| Antes de escribir | 0 | `9680c295` (258 nodos) |
| Escribir Dialog | 25 de 25 en x=2827, y=0; quitados antes, 0 | `9680c295` (258 nodos) |
| Anuncio de borrar | 25, en el contenedor `a11y-diff/dialog` | `9680c295` (258 nodos) |
| Borrar 25 nodos | quitados 25, quedan 0 | `9680c295` (258 nodos) |
| Volver a escribir Dialog | 25 de 25 en x=2827, y=0; quitados antes, 0 | `9680c295` (258 nodos) |

- **Panel de capas:** con la columna escrita, los 25 nodos en el orden del informe, de `cabecera` a `#10`, cada capa con su texto. Después de borrar, las mismas 10 capas que en la subtarea 4 y en el mismo orden.
- **Lienzo:** la columna queda 80 px a la derecha del panel de Include y no tapa nada.
- **Dialog se queda escrito** para la subtarea 7. `9680c295` es la huella que tiene que salir al borrar todo en la subtarea 8.
- **Falta una captura,** la del anuncio antes de la segunda escritura. No hace falta repetirla: el plugin no escribe si la posición, las capas, los nodos o lo que quitaría no coinciden con lo anunciado, y el resultado de la segunda escritura es el mismo que el de la primera.

### ¿Sale lo mismo al volver a escribir?

La huella no responde a esto, porque deja fuera las marcas. Se comprobó con las capturas:

- **D, con un script que mide los píxeles** (fuera del repo):
  - Las dos columnas tienen 11 tarjetas con los mismos colores y en el mismo orden (Media, Alta, Alta, 4 Media y 4 Baja).
  - Un solo factor de escala explica los 22 bordes de las tarjetas, con un error máximo de 1,1 px.
  - El dibujo del texto de cada tarjeta se parece más a su pareja (correlación de 0,92 a 0,98) que a cualquier otra tarjeta (0,88 como mucho).
- **Visual:** los 12 textos de la primera escritura, leídos en las capturas ampliadas, coinciden con los que arma `code.js` a partir del JSON. De la segunda solo hay una captura a escala pequeña: su texto se apoya en la correlación, no en una lectura.

### Lo aprendido

- **Lo que el simulado no podía decir:**
  - Inter está disponible en la app de Windows, en Regular y en Bold.
  - El alto de cada tarjeta es de 15 px por línea más 24 de margen, y coincide con las líneas que se leen. No se corta ningún texto.
  - La columna mide unos 2.385 px de alto, casi el triple que el frame. Al terminar de escribir, la vista encuadra las dos cosas y las tarjetas no se leen: en la demo hay que ampliar.
  - El contraste del texto en el lienzo es de 14,0:1 (Alta), 14,4:1 (Media) y 15,7:1 (Baja), como estaba previsto.
- **La ventana del plugin tiene un fallo de contraste que la prueba en Linux no podía ver.** La frase gris de arriba sale en `#7F7F7F` sobre blanco: 4,0:1, y AA pide 4,5:1. `ui.html` usa `--figma-color-text-secondary`, que solo existe dentro de Figma. En Linux, axe midió el color de reserva (`#555`, 7,5:1) y no encontró violaciones. Un axe limpio fuera de Figma no cubre los colores del tema.
  - Decidido el 2026-12-29, se aplica en la subtarea 7: usar `--figma-color-text`, el color del resto de la ventana (17,4:1).
- **Una clave no se copia de una captura.** En la ventana, la `I` mayúscula y la `l` minúscula se ven iguales. La nota de la subtarea 4 y el anuncio del chat llevaban la clave mal. La buena es la de `intent/`, `FMe5iWsIxSfRnhgJNjcCXw`, y la nota ya está corregida. No afectó a la escritura, porque el plugin compara con el JSON.

## Subtarea 7: Button, Input field y Tabs (2026-12-29)

### Antes de escribir (2026-12-29)

- **Arreglo de contraste aplicado.** En `ui.html` se quita la regla del gris y la frase hereda `--figma-color-text`, el color del resto de la ventana.
- **D, axe con los colores del tema de Figma.** La prueba lleva ahora los colores medidos en las capturas (texto `#1A1A1A`, secundario `#7F7F7F`, fondo `#FFFFFF`).
  - Versión anterior: color-contrast, 4:1, en los cinco estados de la ventana (inicio, anuncio, escrito, anuncio de borrar y error).
  - Versión nueva: ninguna violación.
  - Sin esos colores, las dos salen limpias: por eso la subtarea 5 no lo vio.
  - Solo cubre el tema claro. Del oscuro, sin datos.
- **Ensayo con el Figma simulado,** con Dialog ya escrito en una sesión anterior:
  - Button, 13 de 13 nodos en x=4147, y=0. Input field, 9 de 9 en x=3707, y=927. Tabs, 11 de 11 en x=3267, y=927.
  - Con Dialog suman 58. La huella no cambia, no se quita nada y la columna de Dialog no se toca.
- **Un solo viaje a Windows para las subtareas 7 y 8** (decidido el 2026-12-29). Con las cuatro columnas escritas, se vuelve a exportar Dialog y después se borran las 58 marcas. Si algo de la 7 sale distinto, no se borra.
- **Ensayo de la subtarea 8,** también simulado:
  - El exportador da el mismo JSON con las 58 marcas que sin ellas, salvo `exportedAt`. El Dialog simulado se construyó a partir de `intent/dialog.json`, así que la prueba de verdad es la de Figma.
  - El borrado quita 58 y deja 0, con la misma huella. No hace falta cargar el JSON para borrar.
- **Las frases de las instrucciones salen del ensayo,** no se copian a mano. Un script comprueba que cada una es la que enseña la ventana, para que no se repita lo de la `I` y la `l`.

### Qué se vio en Figma (2026-12-29)

Trece capturas, `dialog.json` y `notas.txt` (no versionados, en la partición compartida), de las subtareas 7 y 8.

| Paso | Nodos `a11y-diff/` | Huella de la página sin marcas |
| --- | --- | --- |
| Escribir Button | 13 de 13 en x=4147, y=0 | `9680c295` (258 nodos) |
| Escribir Input field | 9 de 9 en x=3707, y=927 | `9680c295` (258 nodos) |
| Escribir Tabs | 11 de 11 en x=3267, y=927 | `9680c295` (258 nodos) |
| Anuncio de borrar | 58, en los cuatro contenedores | `9680c295` (258 nodos) |
| Borrar 58 nodos | quitados 58, quedan 0 | `9680c295` (258 nodos) |

- **D, contraste de la ventana:** la primera frase sale en `#1A1A1A`, 17,4:1. Antes daba 4,0:1.
- **Visual, textos:** las 12 tarjetas y las 3 cabeceras, leídas en las capturas, coinciden con lo que arma `code.js` a partir del JSON. No se corta nada.
- **Visual, estilos nuevos:** los huecos salen en gris y la candidata en blanco con borde discontinuo. Dialog no tenía ninguno de los dos.

## Subtarea 8: comprobación final (2026-12-29)

Los cinco puntos de «Cómo se comprueba» de [plan.md](../specs/plan.md):

1. **D, JSON:** 20 filas de discrepancia (19 causas), 2 huecos, 1 candidata y 1 J pendiente. Generado otra vez, es igual al usado en Figma salvo `generatedAt`. Con una fila menos en `report/dialog.md` (la #9), `marks` falla con 2 problemas y no escribe.
2. **D, plugin:** nodos esperados en las cuatro columnas. Después de borrar quedan 0, con la huella de antes de la primera escritura.
3. **D, exportador:** exportado con las 58 marcas puestas, `dialog.json` solo se diferencia de `intent/dialog.json` en `exportedAt`.
4. **D, código:** `createFrame`, `createText`, `appendChild`, `resize`, `setRangeFontName`, `remove()` y las asignaciones a nodos solo aparecen en el bloque `WRITES` de `code.js`.
5. **Visual:** las cuatro columnas están en la franja y no tapan nada. Dialog, Input field y Tabs se ven a la altura de su columna. El frame de Button queda fuera de las capturas con marcas: su altura (y=0) sale del anuncio, no de una imagen.

**«Hecho cuando»:** se han hecho en Figma todos los pasos de la demo. La página está ahora sin marcas; el plugin las vuelve a escribir.

### Lo aprendido

- **Una prueba que falla no basta: hay que mirar por qué falla.** El primer intento con el informe alterado dio `exit 1` sin mensaje, porque la rama de los informes es anterior al comando `marks`. El fallo no tenía que ver con la fila quitada. Desde `main`, el error dice qué conteo no cuadra.
- **La hora de Windows parece ir una hora atrasada** (inferido: las capturas tienen una hora anterior a la de las instrucciones que siguen). `exportedAt` puede llevar ese desfase. No afecta a ninguna comprobación.
