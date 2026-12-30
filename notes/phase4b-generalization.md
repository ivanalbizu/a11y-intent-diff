# Fase 4b: generalización

Las ramas `phase4b-measure` (`afd1d57`) y `phase4b-verify` (`32772fd`) solo existen en local, igual que las de `sds/`. Los informes de `phase4b-verify` están en [report/seeded-bugs-2/](../report/seeded-bugs-2/README.md); los de `phase4b-measure` no se publican.

## Siembra (tarea 1)

2026-12-17. Copiado del registro sellado al contar (tarea 4). La tabla de fallos y la reproducción están en [seeded-bugs.md](seeded-bugs.md#banco-ciego-de-la-fase-4b). Lo que sigue se escribió antes de medir y no se ha corregido; el resultado está en «Conteo».

### Cómo se cumplen las reglas del banco

- **Entre 3 y 5:** 4.
- **Mezcla de tipos:** D que hoy cumple, 2-2 (`activation.default`) y 2-3 (`focus.initial`); J, 2-4 (`dismiss.visibleButton:acción`, que en la fase 4 solo salió como «cumple»); sin intención y sin axe, 2-1.
- **Niveles:** componente, 2-1 y 2-2; instancia, 2-3 y 2-4.
- **Categorías nuevas:** ninguna está en la lista de verdad ni en los ejemplos de `SKILL.md` y `severity.md`.
  - Interpretación: «ejemplo» es un caso concreto de la skill (agrupar, la tabla J, candidatas, las reglas de contexto). Las «Claves típicas» de `severity.md` (M4 nombra `focus.initial`) son la escala, no ejemplos calibrados con la lista.
  - 2-2 ya se consideró y se descartó en la fase 2 (`notes/phase2-testbed.md`), para dejar Tabs limpio. No está en la lista de verdad. En la 4b los falsos positivos se cuentan en todos los componentes, así que Tabs ya no hace falta como control.
  - 2-4 es de la familia «cerrar», como S3 (Escape) y R11 (clic fuera), pero mide otra cosa: qué botón cierra. Es la única clave J del núcleo que la lista no ejercita.
- **No tocan lo que leen las 16 entradas.** Interpretación: un fallo «toca» una entrada si cambia algo que su detección lee.
  - `compare` de los 4 componentes, después de sembrar: salen las 16 igual que en la fase 4.
    - Button: `name.iconOnly` (S1), `states:pressed` (R9) y el falso positivo `states:loading`.
    - Input field: `label.visible`, `name.from` y `name.notFrom` (S2), `autocomplete` (R8) y la J `description.announced`.
    - Dialog: `name.from` (R1, R2), `dismiss:Escape` (S3), `dismiss:outside-click` (R11), `description.linked` (R3), `name` y `headings[0].text` (R4), `headings[0].level` (S4) y `focusOrder` (R5).
    - Tabs: `name.required` y `name` (R6), `items` (R7).
  - axe da las mismas tres (S1, S2 y S5). El manifest de Button no cambia: R10 (candidata `href`) sigue igual.
  - **Riesgo anotado, 2-4 y S3:** la regla de contexto «`dismiss:Escape` es M2 si `dismiss:buttons` cumple» se sigue cumpliendo en Body Bleed, porque «Refund» cierra. Pero si la skill juzga que cerrar ejecutando la acción no cuenta como salida, puede subir S3 a A2 en esa story y partirlo en filas `a` y `b`. Si pasa, se cuenta como un cambio de contexto causado por 2-4, no como una regresión.

### Previsión (antes de medir)

| # | Qué hará el sistema | Por qué |
| --- | --- | --- |
| 2-1 | Perdido | No hay clave de foco visible en la intención, axe no comprueba el foco visible y la skill solo propone candidatas por `href`. Causa: núcleo (no comprueba el foco visible) y skill (lista cerrada de candidatas) |
| 2-2 | Detectado, nivel instancia (no coincide) | `compare` lo da como instancia: Tabs tiene una sola story (límite conocido). La skill no cambia el nivel de `compare`; como mucho, una nota J. Severidad incierta: M2 o «sin datos» |
| 2-3 | Detectado, instancia, M4 | D directo de `compare`, con un criterio que lo nombra |
| 2-4 | Detectado si la skill separa la story | `compare` da la J como una fila de componente con un real por story. La skill tiene que juzgar story a story (regla 4: filas `a` y `b`) y ver que «Refund» es la acción. Severidad incierta: A2 o Media |

### Medición del banco

- `compare`: tabs, 7 s; dialog, 28 s; button e input-field, sin cambios frente a la fase 4.
- Storybook 11.0.5 en http://localhost:6006, con `sds/` en `seeded-bugs-2`.

### Lo aprendido al sembrar

1. **Las claves que hoy cumplen son el mejor sitio para sembrar.** Rompen una comprobación que existe, y la lista de verdad no las ha ejercitado nunca.
2. **La única J del núcleo que la lista no ejercita es `dismiss.visibleButton:acción`.** Las otras dos (`description.announced` y `keys.activate:rol`) ya tienen una entrada (pendiente y R10). Con más claves J, el banco podría medir mejor el juicio.
3. **`compare` junta en una fila de componente una J con un real distinto por story.** Separarlas es trabajo de la skill.
4. **La sonda de `focus.return` depende de que el disparador sea el mismo elemento** (leído en el código, `core/reality/capture.ts`, `prepare`; sin probar). Marca el nodo antes de abrir: si el disparador se desmonta y vuelve a montarse, da «sin datos» con la evidencia «links/ no define «trigger»», que engaña. Por eso no se sembró un fallo de foco de vuelta. Es una propuesta para el núcleo, para después de medir.
5. **Un fallo de CSS no deja rastro en el árbol.** Ni `compare`, ni axe, ni el código de la story que ve la skill dicen nada del foco visible. Hace falta una comprobación visual (capturas con y sin foco), y eso es código, no juicio.

## Medición a ciegas (tarea 2)

2026-12-17. `/a11y-report todos` en una sesión nueva. Informes en la rama `phase4b-measure`, commit `afd1d57`.

### Condiciones

- **Leído:** `CLAUDE.md`, `specs/constitution.md`, `specs/tasks.md`, la skill (`SKILL.md` y `severity.md`) y lo que devuelven las herramientas.
- **No leído:** `specs/plan.md`, `notes/`, el registro sellado y el `git log` de `seeded-bugs-2` (del reflog de `sds/`, solo las líneas de checkout). Tampoco los informes de la fase 4 antes de escribir los nuevos.
- **`sds/`:** rama `seeded-bugs-2` (`6e9e014`), sin cambios pendientes. Skill sin cambios.
- **Salvedad, Storybook:** arrancó a las 21:27 y la rama cambió a las 21:31. No se reinició, porque no lo arrancó esta sesión. Vite recarga los archivos cambiados, pero comprobarlo habría obligado a mirar qué cambió. Si en la tarea 3 se pierde un fallo cuyo cambio Vite pudo no recargar (manifest, índice de stories), hay que repetir ese componente con Storybook reiniciado.
- **Contaminación posterior:** al volver a `main` tras el commit, el editor mostró el diff de los informes de `button` y `tabs` de la fase 4. Los informes a ciegas ya estaban en el commit.

### Coste

| Herramienta | Llamadas | KB |
| --- | --- | --- |
| `compare` | 4 | 7,0 |
| `docs-show` | 4 | 21,4 |
| `get_reality` | 5 | 6,2 |
| `test-run` | 4 | 3,7 |
| `docs-show-story` | 1 | 0,3 |
| **Total MCP** | **18** | **38,7** |

Unos 4,5 min entre la primera y la última llamada MCP. Fuente: la transcripción de la sesión (bytes del texto de cada resultado).

### Resultado, sin contar todavía contra el registro

| Componente | Causas (A · M · B) | Huecos | Candidatas | J pendientes | axe |
| --- | --- | --- | --- | --- | --- |
| button | 1 (1 · 0 · 0) | 2 | 1 | 0 | 1 |
| input-field | 3 (0 · 3 · 0) | 0 | 0 | 1 | 2 |
| dialog | 9 (2 · 3 · 4) | 0 | 0 | 0 | 0 |
| tabs | 3 (0 · 1 · 2) | 0 | 0 | 0 | 0 |
| **Total** | **16 (3 · 7 · 6)** | **2** | **1** | **1** | **3** |

### Decisiones de juicio que la skill no fijaba (revisar en la tarea 3)

1. **dialog #2, `dismiss.visibleButton:acción` → Alta · A2.** La skill manda el fallo a Discrepancias, pero no dice qué id de severidad le toca. Leí el «salir» de A2 como salir sin ejecutar la acción. En body-bleed, ni Escape ni el clic fuera cierran, y el único botón que cierra es «Refund». Otra lectura posible: M2 o «sin datos».
2. **input-field #1, axe `color-contrast` sin clave en la intención.** El formato pide un esperado de la intención. Usé el umbral de WCAG y lo atribuí al componente con `docs-show-story`, porque la story solo pasa el texto de la descripción.
3. **tabs #1, `activation.default` → Media · M2.** Para decidir entre M2 y A2 usé `get_reality` con pasos (ArrowRight y Enter). El paso 5 de la skill solo nombra `get_reality` para roles y descripción; lo usé porque el criterio de severidad lo necesitaba. Además, nota J: la story no pasa `keyboardActivation` y el manifest dice `'automatic'`, así que la causa parece del componente, aunque `compare` la da como instancia.
4. **El manifest describe otro componente** en button (IconButton) y en input-field (TextareaField). H1, H2 y C1 de button se apoyan en ese doc.
5. **dialog #3 y #7** (Escape y clic fuera fallan en las 3 stories) se dejan como causas separadas, con nota J de posible causa común y de posible artefacto en el punto del clic.

## Conteo (tarea 3)

2026-12-17. El registro (`../a11y-intent-diff-sealed/seeded-bugs-2.md`) se abrió después del commit de los informes. Reglas de conteo: `plan.md`, «Prueba de generalización». La columna «¿Lo detecta el sistema?» del registro ya está rellena.

### Fallos sembrados: 3 de 4 detectados

| # | Fallo | Informe 4b | Severidad (informe · registro) | Nivel (informe · registro) | ¿Salió como se previó? |
| --- | --- | --- | --- | --- | --- |
| 2-1 | Button no muestra el foco (CSS) | Perdido | — · Media M3 | — · componente | Sí: perdido |
| 2-2 | Tabs, activación manual por defecto | tabs #1 | M2 · M2 ✓ | instancia · componente ✗ | Sí: detectado, en instancia |
| 2-3 | `autoFocus` en «Amount» (controlled) | dialog #4 | M4 · M4 ✓ | instancia · instancia ✓ | Sí |
| 2-4 | «Cancel» sin `onPress` (body-bleed) | dialog #2 | A2 · A2 ✓ | componente · instancia ✗ | Sí: separó la story en «Juicio» |

- **2-1, perdido.** Causa triple: el núcleo no lo comprueba (la intención no tiene clave de foco visible y nada lee estilos), axe no lo ve y la skill no lo propone (candidatas solo por `href`, nunca desde nodos sin intención). Ninguna pieza lo cubre.
- **Severidad: 3 de 3.** Incluida la de 2-4, que la skill no fijaba: A2, leyendo «salir» como salir sin ejecutar la acción. El riesgo del registro (partir S3 en filas `a` y `b` con A2) no pasó: S3 sigue en M2, con «ver #2».
- **Nivel: 1 de 3.** Los dos fallos salen del nivel D de `compare`, que la skill no puede cambiar. Las dos notas J aciertan:
  - 2-2: `compare` da instancia porque Tabs tiene una sola story. La nota dice «la causa parece del componente», y el cambio está en `Tab.tsx`.
  - 2-4: `compare` da la J de una regla de componente a nivel componente, aunque solo falle en una story. La nota dice «la causa parece de la instancia (Cancel sin `onPress`)».
- **Elemento de 2-4:** la columna nombra `button «Refund»`, el síntoma (el único que cierra). «Cancel», que es lo que hay que arreglar, sale en Real y en Evidencia. Lo cuento como detectado, con esa salvedad.

### Regresión: 16 de 16

Las 16 entradas salen con la severidad y el nivel de la fase 4. Solo cambia la numeración de Dialog, porque entran #2 y #4.

| Entrada | Informe 4b | Severidad | Nivel |
| --- | --- | --- | --- |
| S1 · S2 · S5 · R8 | button #1 · input-field #2 · input-field #1 · input-field #3 | A1 · M1 · M3 · M3 ✓ | instancia · instancia · componente · instancia ✓ |
| S3 · S4 · R1 · R2 | dialog #3 · #8 · #1a · #1b | M2 · B2 · A1 · M1 ✓ | componente · instancia · componente · componente ✓ |
| R3 · R4 · R5 · R11 | dialog #6 · #5 · #9 · #7 | B1 · M1 · B2 · B4 ✓ | componente · instancia · instancia · componente ✓ |
| R6 · R7 · R9 · R10 | tabs #2 · tabs #3 · button H1 · button C1 | B2 · B3 · H · B5 ✓ | instancia · instancia · componente · componente ✓ |

### Falsos positivos: 0

Las tres secciones que cuentan tienen 20 filas (1a y 1b por separado): 16 de la lista de verdad, 3 del registro y `states:loading` (button H2), que ya está explicado. No cuentan:
- `description.announced`, J pendiente de lector.
- El `title=""` del `<input>`, que solo está en Notas.

### Notas J desviadas

- **R11 (dialog #7), por tercera ejecución seguida.** Lleva «posible artefacto» porque el clic cae en `div.dialog-container`. La hipótesis («si ese contenedor fuera una envoltura del panel y no el fondo, el clic no contaría como fuera») describe justo una de las dos causas reales: `.dialog-container` ocupa toda la ventana. Pero lo presenta como un fallo de la sonda, no de SDS. Resta, igual que en la fase 4.
- **#3 y #7, «posible causa común en la capa del modal».** A medias: las dos causas están en `DialogModal` → `RACModalOverlay`, pero en props distintas (`isKeyboardDismissDisabled` sembrado; `isDismissable`, que no se pasa). Separarlas fue lo correcto. La nota es inocua.

### Salvedades de la tarea 2, cerradas

- **Storybook:** 2-2 (`Tab.tsx`), 2-3 y 2-4 (stories) se detectaron, así que Vite sirvió el código nuevo. 2-1 (CSS) se habría perdido igual: nada lee estilos.
- **Contaminación posterior:** no afecta. Los informes ya estaban en su commit.
- **Decisiones de juicio de la tarea 2:** coinciden con el registro o con la fase 4. La 1 (A2), con el registro. La 2 (contraste en componente, M3) y la 4 (manifest de otro componente), con la fase 4. La 3 (M2 en Tabs), con el registro. La 5 se trata arriba.

### Tamaño y tiempo

| | Fase 4 (principal · subagente) | Fase 4b |
| --- | --- | --- |
| Llamadas MCP | 19 · 18 | 18 |
| Respuestas | 39,3 · 38,7 KB | 38,7 KB (`docs-show` 21,4) |
| Skill completa | unos 4,5 min · 4 min 18 s | 4 min 58 s |
| Por componente (button · input-field · dialog · tabs) | subagente: 65 · 40 · 130 · 23 s | 50 · 50 · 158 · 40 s |

- **`get_reality`:** 5 llamadas. button, input-field, dialog y controlled, más Tabs con pasos (ArrowRight y Enter) para elegir entre M2 y A2. En la fase 4 fueron 6, sin Tabs.
- **Dialog tarda más** por las dos filas nuevas (2-3 y 2-4) y la J que hay que separar por story.
- **Método distinto:** en la 4b, los tamaños salen de la transcripción (bytes del texto de cada resultado). En la fase 4 se repitió cada llamada fuera de la sesión. Son comparables, pero no idénticos.
- **Informes, en KB (main · 4b):** button 3,8 · 4,0; input-field 3,8 · 4,2; dialog 5,3 · 6,9; tabs 2,4 · 3,1.

### Lo aprendido

1. **El juicio generaliza donde el núcleo ve.** Los 3 fallos con clave en la intención salen con la severidad prevista, sin cambiar la skill. El que se pierde no tiene clave ni lo ve axe: el límite está en el núcleo y en la intención, no en el juicio.
2. **El nivel falla por regla, no por juicio.** En los dos casos la skill vio el nivel correcto, pero «no cambies el nivel de `compare`» lo deja en Notas, donde el conteo no lo recoge. Candidato para la tarea 5: que `compare` marque su nivel como provisional (una sola story, o J con un real por story) y que el informe muestre el nivel J junto al D.
3. **`dismiss.visibleButton:acción` no tiene id en `severity.md`.** Esta vez A2 coincidió con el registro, pero fue interpretación. Candidato: nombrar la clave en A2 (sin salida que no ejecute la acción) y en M2.
4. **La sonda del clic fuera sigue provocando «posible artefacto»** (3 de 3 ejecuciones). Candidato para el núcleo: que la evidencia diga si el punto cae dentro de la caja del panel y qué tamaño tiene el contenedor. Así la nota sobra.
5. **El foco visible necesita código, no juicio:** capturas con y sin foco («Siembra», «Lo aprendido al sembrar», punto 5). Candidato para el núcleo o para la fase 5.
6. **El elemento de una J de cierre** debería ser el botón que tendría que cerrar («Cancel»), no el que cierra. Candidato para la tabla J de `SKILL.md`.

## Propuestas (tarea 5)

2026-12-17. Los candidatos de «Lo aprendido» del conteo, más el uso de `get_reality` con pasos en Tabs (decisión 3 de la tarea 2), están en `specs/plan.md`, «Propuestas que salen de la medición», con qué cambia y cómo se comprueba cada uno. La 1 (prohibir `notes/` en la skill) se aplicó; las demás esperan confirmación.

- **Lo aprendido:** al pasar los candidatos a propuestas, la del clic fuera resultó más pequeña de lo que parecía. La sonda ya elige un punto fuera de la caja de la raíz (`core/compare/probes.ts`); solo falta decirlo en la evidencia, con el tamaño del elemento que recibe el clic.

## Aplicación de las propuestas (tarea 6)

2026-12-18. Aceptadas las propuestas 2 a 7 (ajustes en `specs/plan.md`). Primero el núcleo (2, 4 y 5) y después la skill (3, 6, 7 y su parte de 2, 4 y 5). Falta comprobar la skill con una ejecución.

### Núcleo: 2, 4 y 5

Con `sds/` en `seeded-bugs-2`, `compare` de los 4 componentes antes y después del cambio. Control en `seeded-bugs`.

- **2, nivel provisional.** Salen provisionales `activation.default` (Tabs, «una sola story») y `dismiss.visibleButton:acción` (Dialog, «J con un real por story»), como pedía la propuesta. También todas las reglas que fallan o son J en Input field y Tabs, que tienen una sola story.
- **4, clic fuera.** La evidencia de R11 dice ahora: «clic en (5, 5), fuera de la raíz, sobre div.dialog-container (1280×720, toda la ventana; contiene la raíz)».
- **5, foco visible.**
  - `seeded-bugs-2`: falla Button a nivel de componente (2-1) y también los botones de Dialog, porque 2-1 está en `button.css` y afecta a todo Button de SDS (el registro ya lo decía).
  - `seeded-bugs`: Button, Dialog e Input field cumplen. No hay falsos positivos donde el anillo existe.
  - **Hallazgo nuevo, revisado a mano:** el panel de Tabs falla en las dos ramas. `.tab-panel` tiene `outline: none` y ninguna regla `[data-focus-visible]` (`sds/src/ui/primitives/Tab/tab.css`), y React Aria le da `tabindex=0` porque no tiene nada interactivo. Viene de SDS, no de un fallo sembrado, y no está en la lista de verdad.
- **Regresión:** fuera de `focus.visible` y de las marcas de provisional, las líneas de resultado (clave, nivel y elemento) son idénticas a la referencia en los 4 componentes.
- **Tamaño:** las respuestas de `compare` de los 4 componentes pasan de 6.997 a 8.887 bytes. Casi todo son las filas nuevas de `focus.visible` que fallan.

### Lo aprendido

- **Un estado inicial con foco no sirve de referencia.** `story-button-icon-only` abre con el botón enfocado: sin quitarle el foco, la referencia y la captura con foco eran la misma y salía «sin datos». Ahora se desenfoca antes. En un modal, React Aria devuelve el foco (contención), así que el campo «Amount» de `story-dialog-controlled` sigue en «sin datos», como debe.
- **Un fallo sembrado en un componente base aparece en todos los que lo usan.** `focus.visible` no sabe de causas: la skill tendrá que agrupar los fallos de Dialog con los de Button (regla 4 de agrupación).
- **La comprobación ya ha encontrado un fallo real fuera de la lista** (el panel de Tabs). Es el primer resultado del núcleo que no sale de un fallo conocido.
- El formato de texto de `compare` pone la story entre corchetes (`[story-tabs]`) en lugar de paréntesis, para no chocar con «(provisional: …)».

### Skill: 2 a 7

- **Lista de verdad:** el panel de Tabs entra en `notes/seeded-bugs.md` como real #12 (componente, determinista, M3 prevista). Sin eso, la medición siguiente lo contaría como falso positivo. La regresión sigue midiendo las 16 de la fase 4.
- **Qué cambia:**
  - **`SKILL.md`:**
    - nivel provisional (criterio, columna Nivel, orden y agrupación con el J, y una línea en «Antes de escribir»);
    - regla del clic fuera, debajo de la de no borrar un D;
    - elemento de `dismiss.visibleButton:acción` en la tabla J;
    - `get_reality` con `steps` en el paso 5, con sus dos límites.
  - **`severity.md`:**
    - `dismiss.visibleButton:acción` en A2 y regla de contexto (A2 sin Escape, M5 con Escape);
    - M5 nuevo, con «—» en WCAG;
    - `focus.visible` y 2.4.7 en M3.
  - **`plan.md`:** el diseño de la skill (apartados a–e) recoge los cambios con «desde la fase 4b», como hizo el núcleo en su apartado e. «Cómo se cuenta» añade que, con nivel provisional, cuenta el J.
- **Tres detalles de la propuesta 2 que el texto aceptado no fijaba,** decididos antes de aplicar (en `plan.md`, propuesta 2):
  - con qué criterio juzga la skill el nivel: el de axe con una sola story; el veredicto de cada story con una J con un real por story;
  - qué muestra Nivel si la J coincide: «instancia (D, provisional; J igual)»;
  - qué nivel usan orden, agrupación y Story: el J.
- **Comprobado con grep, sin ejecutar la skill:**
  - `notes/` solo sale en la regla (propuesta 1).
  - Cada propuesta tiene su texto en la skill.
  - Los textos que la skill busca en la salida existen en el núcleo, tal cual: «una sola story», «J con un real por story», «fuera de la raíz», «otro».
  - Las claves también: `focus.visible`, `dismiss:outside-click`, `dismiss.visibleButton:acción`.
  - El texto antiguo «Límite conocido» ya no está en `SKILL.md`.
- **Falta:** el «Cómo se comprueba» de cada propuesta necesita una ejecución de `/a11y-report todos` en `seeded-bugs-2`, en una sesión nueva.

### Lo aprendido al aplicar la skill

- **Una propuesta aceptada puede dejar huecos al bajar al texto.** «La skill juzga otro nivel» parecía completo. Al escribirlo faltaba con qué criterio, qué mostrar si coincide y qué nivel ordena. Sin el criterio, el «Cómo se comprueba» de la 2 habría dependido otra vez de una interpretación, que es justo lo que la 4b quería quitar.
- **Un criterio que ya existe se reutiliza.** El criterio de axe para partes internas («ninguna story la configura») sirve igual para el nivel provisional. No hizo falta uno nuevo.
- **Marcar también cuando el juicio coincide.** Si no, el informe no distingue si la skill juzgó el nivel o lo copió. Eso choca con el principio 5 (todo hallazgo es verificable).
- **El grep también cubre el contrato con el núcleo:** la skill depende de cadenas literales de la salida de `compare` («fuera de la raíz», «otro», «(provisional: …)»). Si el núcleo las cambia, la skill falla sin avisar. Conviene repetir este grep cuando cambie `core/format.ts` o `core/compare/probes.ts`.

## Comprobación de la skill (tarea 6, cierre)

2026-12-18. `/a11y-report todos` con `sds/` en `seeded-bugs-2`, sin cambiar la skill. Informes en la rama `phase4b-verify`, commit `32772fd`. La comprobación se hizo después de ese commit, sin volver a ejecutar la skill ni cambiar de rama.

### Condiciones

- **Storybook ya estaba en marcha** y no se reinició. Lo arrancó otra sesión a las 21:45:53, con `sds/` en `seeded-bugs-2` según el reflog, pero mientras corría hubo un viaje a `seeded-bugs` y vuelta (21:50 → 21:51). Salvedad cerrada: Button falla `focus.visible`, que solo pasa con 2-1 (en `seeded-bugs` cumple, ver «Núcleo: 2, 4 y 5»), y Tabs activa en manual (2-2). Vite sirvió `seeded-bugs-2`.
- **No es una medición a ciegas.** La sesión leyó antes la fase 4b de `tasks.md`, que nombra 2-1, el panel de Tabs (real #12) y el nivel de 2-2 y 2-4. Sirve para comprobar las propuestas, no para medir la generalización otra vez.

### Propuestas: 7 de 7 cumplen

| # | Cómo se comprueba | Resultado | Evidencia (informe, #, columna) |
| --- | --- | --- | --- |
| 1 | `grep -n 'notes/'` en la skill solo devuelve la regla | Cumple | Solo `SKILL.md:16`. La ejecución no abrió `notes/` hasta después del commit |
| 2 | `activation.default` y `dismiss.visibleButton:acción` provisionales → componente e instancia; las 16 conservan su nivel; las reglas de Input field y Tabs, provisionales y con J instancia | Cumple | tabs #1, Nivel: «instancia (D, provisional) → componente (J)». dialog #2, Nivel: «componente (D, provisional) → instancia (J)». input-field #2 y tabs #3, Nivel: «instancia (D, provisional; J igual)». Regresión 16 de 16 (abajo). Matiz: tabs #2 (real #12) y la J de `description.announced` (input-field, Juicio, Por qué) quedan en componente. #12 ya lo prevé así, y `description.announced` no está en la lista |
| 3 | dialog #2 sale A2 citando la regla | Cumple | dialog #2, Severidad: «Alta · A2: Escape tampoco cierra (ver #3), no queda salida de teclado que no ejecute la acción». M5 no se puede comprobar: en `seeded-bugs-2` Escape no cierra en ninguna story |
| 4 | `compare dialog` da la evidencia nueva y la skill no escribe «posible artefacto» | Cumple | dialog #8, Evidencia: «fuera de la raíz, sobre `div.dialog-container` (toda la ventana; contiene la raíz)… Fuera de la raíz: fallo del componente, no de la sonda». «artefacto» no sale en ningún informe. La evidencia de `compare` ya se comprobó en el núcleo («Núcleo: 2, 4 y 5», punto 4) |
| 5 | Falla en Button en `seeded-bugs-2` y cumple en `seeded-bugs`; lo demás, revisado a mano | Cumple | button #2, Nivel componente, Severidad «Media · M3», Claves `focus.visible`. La parte de `seeded-bugs` no se comprueba aquí: la comprobó el núcleo («Núcleo: 2, 4 y 5», punto 5). Otros componentes: dialog #4 es 2-1 (su Story ya nombra «Refund» y «Cancel»), tabs #2 es la real #12 e input-field cumple |
| 6 | dialog #2 nombra `button «Cancel»` | Cumple | dialog #2, Elemento: `button «Cancel»`; Real: «solo cierra `button «Refund»`». No se puede comprobar el caso de varios botones en una fila: solo hay uno |
| 7 | tabs #1 cita la secuencia en la evidencia | Cumple | tabs #1, Evidencia: «Pregunta (J): ¿alguna tecla activa cuando la flecha no lo hace? `get_reality` con pasos foco en `tab «Default»` → ArrowRight → Enter: `tab «Danger» [focused, selected]` (D)». 1 llamada de un tope de 3. El tope no se puede comprobar |

### Banco ciego: 4 de 4, nivel 4 de 4

| Entrada | Informe | Severidad | Nivel | En la 4b |
| --- | --- | --- | --- | --- |
| 2-1 | button #2 (y dialog #4) | M3 ✓ | componente ✓ | perdido |
| 2-2 | tabs #1 | M2 ✓ | componente (J) ✓ | nivel ✗ |
| 2-3 | dialog #6 | M4 ✓ | instancia ✓ | ✓ |
| 2-4 | dialog #2 | A2 ✓ | instancia (J) ✓; Elemento `button «Cancel»` ✓ | nivel y elemento ✗ |
| real #12 | tabs #2 | M3 ✓ | componente (J) ✓ | no existía |

### Regresión: 16 de 16

| Entrada | Informe | Severidad | Nivel |
| --- | --- | --- | --- |
| S1 · S2 · S5 · R8 | button #1 · input-field #2 · input-field #1 · input-field #3 | A1 · M1 · M3 · M3 ✓ | instancia · instancia (J igual) · componente · instancia ✓ |
| S3 · S4 · R1 · R2 | dialog #3 · #9 · #1b · #1a | M2 · B2 · A1 · M1 ✓ | componente · instancia · componente · componente ✓ |
| R3 · R4 · R5 · R11 | dialog #7 · #5 · #10 · #8 | B1 · M1 · B2 · B4 ✓ | componente · instancia · instancia · componente ✓ |
| R6 · R7 · R9 · R10 | tabs #3 · tabs #4 · button H1 · button C1 | B2 · B3 · H · B5 ✓ | instancia (J igual) · instancia · componente · componente ✓ |

### Falsos positivos: 0

Las tres secciones que cuentan tienen 23 filas (1a y 1b por separado): las 16, 5 del banco ciego (2-1 dos veces: button #2 y dialog #4), la real #12 y `states:loading` (button H2), que ya está explicado. No cuenta `description.announced`, J pendiente de lector.

### Coste frente a la 4b

| Herramienta | 4b: llamadas · KB | Ahora: llamadas · KB |
| --- | --- | --- |
| `compare` | 4 · 7,0 | 4 · 8,9 |
| `docs-show` | 4 · 21,4 | 4 · 21,4 |
| `get_reality` | 5 · 6,2 | 2 · 3,5 |
| `test-run` | 4 · 3,7 | 4 · 3,7 |
| `docs-show-story` | 1 · 0,3 | 2 · 0,9 |
| **Total MCP** | **18 · 38,7** | **16 · 38,5** |

- **Tiempo:** 5 min 3 s de la primera llamada a la última escritura (4 min 42 s entre la primera y la última llamada MCP). Por componente (button · input-field · dialog · tabs): 56 · 49 · 146 · 52 s. En la 4b: 4 min 58 s; 50 · 50 · 158 · 40 s.
- **Por componente, KB de respuestas (`docs-show` aparte):** button 8,4 (5,4), input-field 11,8 (8,2), dialog 12,7 (5,3), tabs 5,6 (2,5).
- **Método:** el de la 4b, bytes del texto de cada resultado en la transcripción, sin contar dos resultados duplicados (mismo id de llamada).
- **Informes, en KB (4b · ahora):** button 4,0 · 4,2; input-field 4,2 · 4,0; dialog 6,9 · 7,6; tabs 3,1 · 3,6.

### Lo aprendido

- **Las propuestas cierran lo que la 4b perdía, sin subir el coste.** 2-1 se detecta, el nivel pasa de 1 de 3 a 4 de 4 en el banco ciego y el elemento de 2-4 es el que hay que arreglar. La regresión sigue en 16 de 16 y los falsos positivos en 0.
- **El coste se movió de `get_reality` a `compare`.** `compare` crece 1,9 KB, casi todo `focus.visible`, que nombra rol y nombre de cada parada. Con eso la skill no necesitó `get_reality` para los roles de la candidata `href` ni para el texto de input-field. La duda de dialog #2 la resolvió `docs-show` (`Cancel` sin `onPress`). Quedan 2 llamadas: la descripción dentro de la raíz (dialog #7) y la tecla de tabs #1.
- **`docs-show` sigue siendo más de la mitad** (21,4 de 38,5 KB), y en Button e Input field describe otro componente (IconButton y TextareaField).
- **Un fallo de un componente base sale en cada componente que lo usa.** dialog #4 es 2-1 visto desde Dialog. La skill agrupa por informe y no puede juntar causas entre componentes: lo dejó en Notas («ver `report/button.md` #2»). El conteo lo resuelve porque la lista nombra esos botones en la Story de 2-1.
- **El «Cómo se comprueba» de la 2 era una previsión, no un criterio.** «La J las deja en instancia» se escribió antes de `focus.visible`. El criterio de nivel funcionó tal cual y llevó el panel de Tabs a componente, como prevé la real #12.
- **`docs-show-story` repite `docs-show` cuando el componente tiene una sola story** (Tabs, 0,6 KB). Es un coste pequeño, sin propuesta.
