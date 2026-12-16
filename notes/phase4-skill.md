# Fase 4, tarea 3: skill de juicio

Hecho el 2026-12-16 contra la rama `seeded-bugs` de `sds/`. Diseño en [plan.md](../specs/plan.md), «Skill de juicio de la fase 4».

- `.claude/skills/a11y-report/SKILL.md` (10,2 KB): pasos, agrupación por causa, atribución, resultados J, candidatas, huecos y formato exacto del informe.
- `.claude/skills/a11y-report/severity.md` (3,5 KB): escala Alta/Media/Baja más H (sin severidad), 12 criterios con id y reglas de contexto.
- `report/`: `button.md` (3,3 KB), `input-field.md` (3,2 KB), `dialog.md` (5,0 KB) y `tabs.md` (1,9 KB).

Decisiones al confirmar: axe entra en la skill (`test-run`), y `states:loading` cuenta como falso positivo explicado, sin tocar la lista de verdad.

**Cómo se generaron:** seguí `SKILL.md` a mano, paso a paso, porque al generarlos la skill aún no aparecía en la lista de la sesión. En esa sesión ya se había leído la lista de verdad para diseñar la skill: ver «Límite de esta medición».

## Resultado frente a la lista de verdad

Las 16 entradas están en los informes y no se escapa ninguna. Quién decide:

- **«Hay discrepancia»:** D en 15 (`compare` o axe) y J en 1 (R10, candidata).
- **Severidad, agrupación y atribución de axe:** siempre J.

| # | Informe y fila | ¿Hay discrepancia? | Severidad (skill, J) | Lista | Nivel |
| --- | --- | --- | --- | --- | --- |
| S1 | button #1 | D: `name.iconOnly` + axe `button-name` | Alta · A1 | Alta | Instancia ✓ |
| S2 | input-field #2 | D: `label.visible`, `name.from`, `name.notFrom` + axe `label-title-only` | Media · M1 | Media | Instancia ✓ |
| S3 | dialog #2 | D: `dismiss:Escape` | Media · M2 | Media | Componente ✓ |
| S4 | dialog #6 | D: `headings[0].level` | Baja · B2 | Baja | Instancia ✓ |
| S5 | input-field #1 | D: axe `color-contrast`. Nivel componente: J | Media · M3 | Media | Componente ✓ |
| R1 | dialog #1a | D: `name.from` | Alta · A1 | Alta | Componente ✓ |
| R2 | dialog #1b | D: `name.from` | Media · M1 | Media | Componente ✓ |
| R3 | dialog #4 | D: `description.linked` | Baja · B1 | Baja | Componente ✓ |
| R4 | dialog #3 | D: `name` + `headings[0].text` | Media · M1 | Media | Instancia ✓ |
| R5 | dialog #7 | D: `focusOrder` | Baja · B2 | Baja | Instancia ✓ |
| R6 | tabs #1 | D: `name.required` + `name` | Baja · B2 | Baja | Instancia ✓ |
| R7 | tabs #2 | D: `items` | Baja · B3 | Baja | Instancia ✓ |
| R8 | input-field #3 | D: `autocomplete` | Media · M3 | Media | Instancia ✓ |
| R9 | button H1 | D: `states:pressed`. Que es un hueco: J | Sin severidad · H | Sin severidad | Componente ✓ |
| R10 | button C1 | J: candidata por la prop `href` del manifest; sin árbol | Baja · B5 | Baja | Componente ✓ |
| R11 | dialog #5 | D: `dismiss:outside-click` | Baja · B4 | Baja | Componente ✓ |

### Falsos positivos

| Informe | Clave | Valoración |
| --- | --- | --- |
| button H2 | `states:loading` | Falso positivo explicado: la intención de la fase 3 pide un estado que SDS no ofrece (igual que R9), pero la lista de la fase 2 no lo recoge. La lista no se cambia. El informe lo pone en «Huecos», sin severidad |

Tabs: solo R6 y R7. Ningún falso positivo.

### Ni acierto ni falso positivo

- `description.announced` (input-field, Juicio): pendiente de lector. El informe no afirma que haya discrepancia; da el paso para verificarlo con Orca.
- `dismiss.visibleButton:acción` (dialog, Juicio): cumple. «Cancel» está en las 3 stories.

### Duplicados absorbidos

Entran 18 fallos y 2 J de `compare` y 3 violaciones de axe; salen 13 discrepancias por causa, 2 huecos, 1 candidata y 2 veredictos J.

- S2: 4 → 1.
- S1, R4 y R6: 2 → 1 cada uno.
- La regla 4 trabaja en sentido contrario: un solo resultado (`name.from` de Dialog) sale en dos filas, R1 y R2, con severidades distintas.

### Límite de esta medición

- **Las severidades coinciden 16 de 16, pero por construcción.** Los criterios se escribieron después de leer la lista de verdad, y los informes se generaron en la misma sesión. Es una calibración, no una validación independiente.
- **La prueba limpia es de la tarea 4:** `/a11y-report todos` en una sesión nueva (la skill sola, sin la lista en contexto), comparando con esta tabla. Mejor aún, un fallo nuevo que no esté en la lista.

## Lo aprendido

1. **El manifest no siempre describe el componente de la intención.** `docs-show sds-primitives-buttons` describe IconButton, aunque `meta.component` es Button. `docs-show sds-primitives-inputs` describe TextareaField. Storybook da un componente por doc. Las comprobaciones `states:*` del núcleo leen, por tanto, las props de IconButton: aquí da igual porque las dos comparten `AnchorOrButtonProps`, pero es un riesgo silencioso del núcleo. La skill lo anota como límite de la evidencia.
2. **`test-run` sí da el detalle cuando hay violaciones:** regla, `impact`, HTML del elemento y mensaje (como avisos, sin suspender). En la fase 1 parecía un resumen porque no había ninguna violación.
3. **axe y `compare` se corroboran.** S1 y S2 salen por las dos vías: son dos fuentes D independientes para la misma causa.
4. **La severidad necesita contexto que `compare` ya trae.** Escape es M2 solo porque `dismiss:buttons` cumple. Para dos criterios hizo falta algo más: `get_reality` (la descripción está dentro del diálogo en las 3 stories, B1; y el rol `button` de las stories de Button, para la candidata) y `docs-show-story` (la story de Input field no configura el color de la descripción, así que S5 es del componente).
5. **Un id por criterio hace verificable el juicio.** «Media · M2: Cancel cierra» dice de dónde sale la severidad y qué dato la sostiene. Sin id, la severidad sería una opinión.
6. **Prohibir leer la lista de verdad es una regla de la skill, no del entorno.** Nada impide que el agente abra `notes/seeded-bugs.md`. La medición solo vale si la sesión que genera el informe no la ha leído.
7. **Una skill nueva sí aparece en la sesión que la crea, al contrario que un servidor MCP nuevo.** `a11y-report` entró en la lista de skills unos minutos después de escribirla, cuando los informes ya estaban hechos a mano. Aun así, la medición limpia pide otra sesión, por el punto 6.
8. **Coste:** `compare` de los 4 componentes, unos 40 s (Dialog, 28 s); `test-run` de 7 stories y 5 `get_reality`, otros 40 s más o menos. Los informes ocupan entre 1,9 y 5,0 KB.

## Medición limpia (tarea 4), ejecución en paralelo

> Hay dos mediciones limpias de la tarea 4, hechas a la vez sobre el mismo árbol. Esta es la del subagente (empezó a las 22:25:04). La de la sección siguiente, «Medición limpia (tarea 4)», es la de la otra sesión (desde las 22:25:40): sus informes son los que quedan en `report/` y su resumen es el de `specs/tasks.md`. Las dos llegan al mismo resultado. Conviene fusionarlas.

Hecha el 2026-12-16 en una sesión nueva (un subagente), rama `phase4-measure` desde `main`, con `sds/` en `seeded-bugs`. Antes de ejecutar la skill solo leí `specs/constitution.md` y la fase 4 de `specs/tasks.md`. La lista de verdad, este archivo, `phase1-findings.md` y `report/` los leí después. Invoqué `/a11y-report todos` con la herramienta Skill. Estaban todas las herramientas MCP que nombra (`compare`, `get_reality`, `test-run`, `docs-show`, `docs-show-story`), así que no hizo falta ninguna alternativa. No cambié la skill.

**Límites de la limpieza:**

- **Fuga pequeña:** la fase 4 de `tasks.md` ya decía «16 entradas», «1 falso positivo explicado, `states:loading`» y que al núcleo se le escapan S5 y R10. No cambió ninguna decisión: la skill manda `states:*` sin prop a «Huecos» por regla, pero la medición no empezó a ciegas del todo.
- **Dos ejecuciones a la vez:** otra sesión de Claude Code, abierta 36 s después en el mismo directorio, hizo la misma tarea en paralelo. Reescribió los 4 informes de `report/` 1 o 2 minutos después de los míos (de 22:27 a 22:30). **Lo que queda en `report/` es su ejecución, no la mía.** No volví a escribir encima para no estropear su medición. Mi ejecución está recreada byte a byte fuera del repo, y la tabla cita las filas de las dos. Ventaja inesperada: son dos ejecuciones en frío que se pueden comparar.

### Resultado frente a la lista de verdad

Las 16 entradas están en los informes, sin ningún escape, en las dos ejecuciones. Quién decidió que hay discrepancia: D en 15 y J en 1 (R10). La severidad coincide con la lista en 16 de 16 y el nivel también (con las severidades de R1–R10 tomadas de `phase1-findings.md`).

| # | Mi informe y fila | `report/` actual (otra sesión) | ¿Hay discrepancia? | Severidad (skill, J) | Lista | Nivel |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | button #1 | button #1 | D: `name.iconOnly` + axe `button-name` | Alta · A1 | Alta | Instancia ✓ |
| S2 | input-field #2 | input-field #2 | D: `label.visible`, `name.from`, `name.notFrom` + axe `label-title-only` | Media · M1 | Media | Instancia ✓ |
| S3 | dialog #2 | dialog #2 | D: `dismiss:Escape` | Media · M2 | Media | Componente ✓ |
| S4 | dialog #7 | dialog #6 | D: `headings[0].level` | Baja · B2 | Baja | Instancia ✓ |
| S5 | input-field #1 | input-field #1 | D: axe `color-contrast`. Nivel componente: J | Media · M3 | Media | Componente ✓ |
| R1 | dialog #1b | dialog #1a | D: `name.from` (sin nombre) | Alta · A1 | Alta | Componente ✓ |
| R2 | dialog #1a | dialog #1b | D: `name.from` (desde el disparador) | Media · M1 | Media | Componente ✓ |
| R3 | dialog #4 | dialog #4 | D: `description.linked` | Baja · B1 | Baja | Componente ✓ |
| R4 | dialog #3 | dialog #3 | D: `name` + `headings[0].text` | Media · M1 | Media | Instancia ✓ |
| R5 | dialog #6 | dialog #7 | D: `focusOrder` | Baja · B2 | Baja | Instancia ✓ |
| R6 | tabs #1 | tabs #1 | D: `name.required` + `name` | Baja · B2 | Baja | Instancia ✓ |
| R7 | tabs #2 | tabs #2 | D: `items` | Baja · B3 | Baja | Instancia ✓ |
| R8 | input-field #3 | input-field #3 | D: `autocomplete` | Media · M3 | Media | Instancia ✓ |
| R9 | button H1 | button H1 | D: `states:pressed`. Que es un hueco: J | Sin severidad · H | Sin severidad | Componente ✓ |
| R10 | button C1 | button C1 | J: candidata por la prop `href` del manifest | Baja · B5 | Baja | Componente ✓ |
| R11 | dialog #5 | dialog #5 | D: `dismiss:outside-click` | Baja · B4 | Baja | Componente ✓ |

**Falsos positivos:** 1, el mismo que antes. button H2 `states:loading`: la intención pide un estado que SDS no ofrece, igual que R9, pero la lista de la fase 2 no lo recoge. Va en «Huecos», sin severidad. En Tabs solo salen R6 y R7: ningún falso positivo.

**Ni acierto ni falso positivo:** `description.announced` (input-field, pendiente de lector; `phase1-findings.md` ya anotó que Orca no lee esa descripción) y `dismiss.visibleButton:acción` (dialog, cumple: «Cancel» está en las 3 stories).

**Nota J desviada en R11 (no es falso positivo, pero resta).** Las dos ejecuciones en frío añadieron por su cuenta la misma nota a dialog #5: «posible artefacto de la sonda», porque las stories pasan `isDismissable` y el clic cae en `div.dialog-container`. Según la lista, es un fallo real del componente con dos causas: `DialogModal` no pasa `isDismissable` a `RACModalOverlay`, y `.dialog-container` ocupa toda la ventana. El D se mantiene, pero quien lea la nota puede descartar un fallo real. La ejecución anterior escribió «no lo parece»: esa seguridad venía de la lista.

### Cambios frente a la medición anterior

`git diff main -- report/` muestra ahora la ejecución de la otra sesión. Comparé las tres (main, la mía y la otra). Ninguna cambia qué entradas se detectan, la severidad, el nivel ni los falsos positivos. Cambian la forma y la numeración:

1. **Dialog, filas 1a y 1b:** la mía las ordena como `compare` (story-dialog primero), así que R1 es #1b. main y la otra sesión ponen primero la fila Alta, y R1 es #1a. La skill no fija el orden de las filas `a`/`b` dentro de una causa.
2. **Dialog, filas 6 y 7:** la mía pone primero `focusOrder` y la otra (como main) primero `headings[0].level`. Son de la misma severidad y el mismo nivel, y la skill no fija el orden: S4 y R5 cambian de número según la ejecución.
3. **input-field #1, columna Story:** «todas (1)» en la mía y en la otra (es la convención de la skill para un resultado de componente); main ponía el id de la story.
4. **Motivos de severidad y redacción:** «M3: WCAG 1.3.5» frente a «M3»; motivos de B2 y B4 dichos de otra manera; la pregunta abierta de C1, reformulada. La otra sesión escribe el nivel en minúscula.
5. **Resumen:** yo copié la plantilla literal («1 discrepancias», «1 J pendientes»); main y la otra sesión concuerdan en singular.
6. **Notas:** la nota de R11 (arriba); la relación de dialog #3 con #1, dicha al revés en main y en las dos ejecuciones en frío (las dos cosas son ciertas); y en la mía, dos límites nuevos: el manifest de Input field es de TextareaField, así que no se puede comprobar «el componente no da alternativa» de M3 en R8, y el rol de la descripción en el árbol queda «sin datos» porque ningún criterio pedía `get_reality`. La otra sesión añade `modal=false` en las 3 stories de Dialog como «sin datos, no es discrepancia».

### Tamaños y tiempo

Medidos repitiendo cada llamada fuera de la sesión: `npm run compare` y `npm run reality` dan el mismo texto que el MCP, y el MCP de Storybook se llamó por HTTP. Los tiempos son de esa repetición.

| Herramienta | Llamadas | KB por llamada | Total | Tiempo |
| --- | --- | --- | --- | --- |
| `compare` | 4 | button 1,0 · input-field 1,3 · dialog 3,1 · tabs 1,0 | 6,4 KB | 42 s (dialog 27 s; button 9 s, con el arranque del navegador) |
| `get_reality` | 5 | button 0,6 · icon-only 0,6 · dialog 2,5 · controlled 1,6 · body-bleed 2,1 | 7,4 KB | 37 s (de 4 a 11 s cada una) |
| `test-run` | 4 | button 1,5 · input-field 1,8 · dialog 0,2 · tabs 0,1 | 3,6 KB | 3 s (menos de 1 s cada una) |
| `docs-show` | 4 | buttons 5,3 · inputs 8,0 · dialog 5,1 · tabs 2,5 | 20,9 KB | < 0,5 s |
| `docs-show-story` | 1 | inputs--story-input-field 0,25 | 0,25 KB | < 0,1 s |
| **Total** | 18 | | **38,7 KB** | unos 80 s de herramientas |

- **Informes de mi ejecución:** button 3,6 KB, input-field 3,6, dialog 5,2 y tabs 2,4 (14,9 KB). En main ocupaban 3,3, 3,2, 5,0 y 1,9; los de la otra sesión, 3,7, 3,7, 5,2 y 2,3.
- **Tiempo total de la skill:** 4 min 18 s, con el juicio y la escritura incluidos: button 65 s, input-field 40 s, dialog 130 s y tabs 23 s.
- **`docs-show` es más de la mitad de los bytes (54 %)**, y de él la skill solo usa la primera línea (qué componente describe), si está `href` y el código de las stories. Es la respuesta que más choca con el principio 4 de la constitución.

### Dónde la skill fue ambigua o me hizo improvisar

Ningún paso se bloqueó ni faltó ninguna herramienta. Las ambigüedades:

1. **Orden de las filas `a`/`b` de una causa:** no se fija. Propuesta: de más a menos grave.
2. **Orden entre causas de la misma severidad y el mismo nivel:** no se fija, así que los números de fila no son estables entre ejecuciones. Propuesta: el orden de `compare`, o citar las filas por clave en las notas.
3. **Columna «Elemento» frente al paso 5:** el formato pide rol y nombre «como en el árbol», pero el paso 5 solo deja llamar a `get_reality` para dos criterios. Para la descripción con poco contraste (axe) no tenía rol y escribí «sin datos».
4. **Atribución de axe con una sola story:** «en todas las stories» siempre se cumple. Y «ningún arg ni prop la toca» no aclara el caso de input-field, donde la story pasa el texto de la descripción pero no su color. Decidí por la propiedad que falla (el color).
5. **Manifest de otro componente** (IconButton en Button, TextareaField en Input field): la skill pide anotarlo, pero no dice si los huecos y la candidata se mantienen. Los mantuve con la salvedad.
6. **«Posible artefacto»:** la skill pide decir cómo comprobarlo, pero el paso 5 no permite comprobarlo (`get_reality` con `steps`). La nota queda abierta y, en R11, apunta en la dirección equivocada.
7. **Plantilla del resumen:** no concuerda en singular. Y «Agrupan <k> resultados de `compare` (fallan o J)» no dice si cuentan los que van a «Huecos» o «Juicio» (yo los conté).
8. **`test-run`** trae la instrucción «fix only what your change caused», que no aplica a una skill de solo lectura. La ignoré.

### Lo aprendido

1. **La detección no dependía de haber leído la lista.** En frío salen las 16 entradas, con la misma severidad y el mismo nivel, y dos veces. Como los criterios de `severity.md` se escribieron mirando la lista, el acierto de severidad sigue siendo en parte por construcción: lo nuevo es que la skill sola los aplica igual. La prueba de verdad sigue siendo un fallo que no esté en la lista.
2. **La variación entre ejecuciones está en la forma, no en el fondo.** Dos ejecuciones en frío dan las mismas filas y severidades, pero numeran distinto. Un número de fila («dialog #6») no sirve como referencia estable mientras la skill no fije el orden.
3. **Sin la lista, el juicio duda donde el código no llega.** En R11 las dos ejecuciones en frío sospecharon de la sonda; la ejecución con la lista sabía que el contenedor ocupa toda la ventana. Una nota J no puede apoyarse en una comprobación que la skill no deja hacer.
4. **Dos sesiones en el mismo árbol se pisan sin aviso.** La skill sobrescribe `report/` sin mirar si alguien lo ha cambiado. Una medición debería correr en un worktree propio.

## Medición limpia (tarea 4)

Hecho el 2026-12-16 en una sesión nueva, rama `phase4-measure` (ya existía, en `7d2ec29`, igual que `main`; no se rehízo). `sds/` en `seeded-bugs`, Storybook en marcha.

- **Qué se leyó antes de terminar los informes:** `specs/constitution.md`, la fase 4 de `specs/tasks.md`, `SKILL.md`, `severity.md` y los ids de story de `intent/` (con `grep`). Nada de `notes/`, ni de `report/` (solo los nombres de archivo), ni de `specs/plan.md`, aunque la skill lo cite como diseño: no hizo falta.
- **Cómo:** `/a11y-report todos` con la skill cargada por la herramienta `Skill`, sin cambiarla. 19 llamadas: 4 `compare`, 4 `test-run`, 4 `docs-show`, 6 `get_reality` y 1 `docs-show-story`.

### Resultado frente a la lista de verdad

Las 16 entradas están en los informes y no se escapa ninguna. Coinciden con la medición anterior la fila, la severidad y el nivel de cada una. Las severidades de la lista se han contrastado con `phase1-findings.md` (R1–R10) y con `seeded-bugs.md` (S1–S5 y R11).

| # | Informe y fila | ¿Hay discrepancia? | Severidad (skill, J) | Lista | Nivel |
| --- | --- | --- | --- | --- | --- |
| S1 | button #1 | D: `name.iconOnly` + axe `button-name` | Alta · A1 | Alta | Instancia ✓ |
| S2 | input-field #2 | D: `label.visible`, `name.from`, `name.notFrom` + axe `label-title-only` | Media · M1 | Media | Instancia ✓ |
| S3 | dialog #2 | D: `dismiss:Escape` | Media · M2 | Media | Componente ✓ |
| S4 | dialog #6 | D: `headings[0].level` | Baja · B2 | Baja | Instancia ✓ |
| S5 | input-field #1 | D: axe `color-contrast`. Nivel componente: J (`docs-show-story`) | Media · M3 | Media | Componente ✓ |
| R1 | dialog #1a | D: `name.from` | Alta · A1 | Alta | Componente ✓ |
| R2 | dialog #1b | D: `name.from` | Media · M1 | Media | Componente ✓ |
| R3 | dialog #4 | D: `description.linked` | Baja · B1 | Baja | Componente ✓ |
| R4 | dialog #3 | D: `name` + `headings[0].text` | Media · M1 | Media | Instancia ✓ |
| R5 | dialog #7 | D: `focusOrder` | Baja · B2 | Baja | Instancia ✓ |
| R6 | tabs #1 | D: `name.required` + `name` | Baja · B2 | Baja | Instancia ✓ |
| R7 | tabs #2 | D: `items` | Baja · B3 | Baja | Instancia ✓ |
| R8 | input-field #3 | D: `autocomplete` | Media · M3 | Media | Instancia ✓ |
| R9 | button H1 | D: `states:pressed`. Que es un hueco: J | Sin severidad · H | Sin severidad | Componente ✓ |
| R10 | button C1 | J: candidata por la prop `href` del manifest | Baja · B5 | Baja | Componente ✓ |
| R11 | dialog #5 | D: `dismiss:outside-click` | Baja · B4 | Baja | Componente ✓ |

- **Quién decide que hay discrepancia:** D en 15 y J en 1 (R10), igual que antes.
- **Falsos positivos:** 1, el mismo y por el mismo motivo: button H2, `states:loading` (D; que sea hueco es J). La intención pide un estado que SDS no ofrece y la lista no lo recoge.
- **Tabs:** solo R6 y R7. Ningún falso positivo.
- **Ni acierto ni falso positivo:** `description.announced` queda pendiente de lector, y `dismiss.visibleButton:acción` cumple: «Cancel» cierra en las 3 stories.
- **Observaciones en Notas que no son discrepancias:** story-button-icon-only abre con el botón enfocado, y el `dialog` tiene `modal=false` con el fondo `inert`. No llevan intención y el informe las marca como «sin datos, no es discrepancia», así que no cuentan como falsos positivos. La rejilla sin nombre de Body Bleed, candidata en la fase 1, no sale: la skill no propone candidatas desde nodos sin intención.

### Diferencias con la medición anterior (`git diff main -- report/`)

Tienen la misma estructura: mismas filas, numeración, severidades con su id, niveles, claves y recuentos del resumen. Cambian 40 líneas de texto en los 4 informes:

1. **Más evidencia del código de la story.** Lo que antes se citaba de `links/` (`.dialog-title`) o solo del árbol ahora sale del código que devuelve `docs-show`:
   - S4: `elementType="h2"`.
   - R5: `<DialogClose>` va antes que el título.
   - R6: `<TabList>` sin `aria-label`.
   - R7: `<Tab id="neutral">Nuetral</Tab>`.

   Por qué: en una sesión limpia, el código está en la respuesta de `docs-show`, mientras que `links/` no es un paso de la skill. El código sostiene además notas J nuevas sobre dónde va el arreglo: en la story para S2, R6 y R7. Coinciden con la fase 1: «`TabList` acepta `aria-label`, la story no lo pasa».
2. **R11: la nota J cambió de sentido.**
   - Antes: «no parece artefacto», porque aquella sesión sabía por la fase 2 que `.dialog-container` ocupa toda la ventana.
   - Ahora: «posible artefacto: comprobarlo con un clic manual». `get_reality` dice dónde cae el clic, pero no el tamaño del contenedor.
   - La fila D se mantiene, como manda la skill. La lista confirma que el fallo es real: la certeza de antes venía de fuera de la skill.
3. **C1 añade una duda:** «¿Button acepta `href`, o solo IconButton?». Aquella sesión sabía que los dos comparten `AnchorOrButtonProps`; esta solo tenía el doc de IconButton. La fase 1 lo resuelve: `Button.tsx:26` pinta un enlace con `href`.
4. **S5, columna Esperado:**
   - Antes: «Intención: sin datos. Regla WCAG 1.4.3 AA».
   - Ahora: «Contraste ≥ 4.5:1 (WCAG AA, según axe)», que ya no dice que la intención no tiene ese dato.
   - La skill no dice qué poner como esperado en una violación de axe sin intención (ver «Ambigüedades», punto 2).
5. **S5, columna Story:** pasa de `story-input-field` a «todas (1)». Aplica al pie de la letra la convención de la skill para el nivel componente.
6. **Notas nuevas:**
   - Por qué `heading.level` cumple: las otras dos stories dan h3.
   - M3 de R8 se apoya en el manifest de TextareaField.
   - R8 podría ser del componente si InputField no reenvía `autoComplete`: sin datos.
   - Las dos observaciones del apartado anterior.
7. **Notas que desaparecen:**
   - «`states:disabled` cumple por `isDisabled`», en button.
   - El paréntesis «la causa 1 tiene además una fila Media», en el resumen de dialog.
   - «La story no muestra error ni campo obligatorio», en input-field.
8. **Cambios de forma:**
   - El nivel va en minúscula; la skill no lo fija.
   - Los decimales llevan punto («4.5:1», «2.09:1»); antes, coma. Es una regresión de estilo.

### Ambigüedades e improvisaciones de la skill

No falló nada y no hubo que cambiarla. Tuve que decidir sin guía en estos puntos:

1. **Ids completos de story para `test-run`:** la cabecera de `compare` da los cortos y la skill no dice de dónde sacar los completos. Los saqué de `intent/` con `grep`; `get_intent` también valdría.
2. **Esperado de una violación de axe sin intención:** no está definido (ver diferencia 4).
3. **Elemento de un hueco del manifest:** no está definido. Usé «Button (manifest)», como `compare`.
4. **Candidata con un doc de otro componente:**
   - `href` está en el doc de IconButton.
   - La apliqué a Button y dejé la duda en «Pregunta abierta».
5. **M3 pide que el componente no dé alternativa.** Con el doc de TextareaField, para InputField eso es sin datos. Asigné M3 y lo dejé en la evidencia.
6. **Recuento de una causa con filas a y b de distinta severidad:** la skill dice dónde se ordena, pero no cómo se cuenta. La conté por la fila más grave.

### Tamaño y tiempo

Medidos después, repitiendo las mismas llamadas: la CLI del núcleo da el mismo texto que el MCP, y el Storybook MCP se llamó por HTTP. Ninguna herramienta MCP informa de su tamaño ni de su tiempo.

| Respuesta | Llamadas | Tamaño | Tiempo por llamada |
| --- | --- | --- | --- |
| `compare` | 4 | 6,4 KB: button 1,0 · input-field 1,3 · dialog 3,1 · tabs 1,0 | button 9,3 s · input-field 2,3 s · dialog 26,7 s · tabs 3,2 s (41,5 s en total) |
| `get_reality` | 6 | 8,1 KB: 0,6–0,7 (Button, Input field) · 1,6–2,5 (Dialog) | 1,9–4,1 s (Button, Input field) · 9–11 s (Dialog) |
| `test-run` | 4 | 3,6 KB: buttons 1,5 · inputs 1,8 · dialog 0,2 · tabs 0,1 | 0,6–0,8 s |
| `docs-show` | 4 | 20,9 KB: buttons 5,3 · inputs 8,0 · dialog 5,1 · tabs 2,5 | < 0,2 s |
| `docs-show-story` | 1 | 0,2 KB | < 0,1 s |
| **Total** | 19 | **39,3 KB** | |

- **Informes:**
  - button: 3,8 KB (antes 3,3).
  - input-field: 3,7 KB (antes 3,2).
  - dialog: 5,2 KB (antes 5,0).
  - tabs: 2,3 KB (antes 1,9).

  Crecen por la evidencia del código y las notas nuevas.
- **Tiempo de la skill completa:** unos 4,5 min de reloj (22:26–22:30), juicio y escritura incluidos. Algo más de 1 min de eso son las herramientas: `compare` y `get_reality` se llevan casi todo.
- **`get_intent`:** no lo usa la skill. Devuelve texto, no el JSON: 0,25–0,42 KB frente a 0,9–2,4 KB del archivo de `intent/`.

### Lo aprendido en la medición limpia

1. **La skill se reproduce sin la lista en contexto:** 16 de 16, mismas severidades y niveles, mismo falso positivo. Lo que se mide es que la sesión no copió la lista.
2. **No se mide la generalización.** Los criterios y los ejemplos de la skill se escribieron después de leer la lista, y se le parecen mucho:
   - «`name` y `headings[0].text`».
   - «Media · M2: Cancel cierra».
   - `name.required` en `tablist` como B2.
   - Una lista cerrada de candidatas que solo tiene `href`.

   Sigue siendo una calibración. La prueba de verdad es un fallo nuevo que no esté en la lista.
3. **La sesión limpia es más prudente donde la anterior usaba conocimiento de fuera** (R11, C1). La duda que deja es correcta según lo que tiene. Para que esas notas sean D, `get_reality` tendría que dar la caja del elemento clicado frente a la ventana, y el manifest el de Button.
4. **`docs-show` es más de la mitad de los bytes** (20,9 de 39,3 KB). La skill solo usa dos datos suyos: qué componente describe el doc y si tiene `href`. Además saca de ahí el código de la story, útil como evidencia pero no imprescindible. Va contra el principio 4 de la constitución. El núcleo ya lee el manifest para `states:*`, así que `compare` podría dar esos dos datos.
5. **El código de la story es buena evidencia para atribuir.** Separa «se arregla en la story» de «se arregla en el componente» mejor que la regla de `compare` de 2 stories o más, que con una sola story lo deja todo en instancia.
