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

## Medición limpia (tarea 4)

Hecha el 2026-12-16 dos veces en frío, a la vez y sobre el mismo árbol: rama `phase4-measure` (igual que `main`, en `7d2ec29`), `sds/` en `seeded-bugs` y Storybook en marcha. Las dos ejecuciones invocaron `/a11y-report todos` con la herramienta `Skill`, con todas las herramientas MCP que nombra y sin cambiar la skill.

| Ejecución | Empezó | Informes | Llamadas |
| --- | --- | --- | --- |
| Sesión principal | 22:25:40 (la skill, de 22:26 a 22:30) | Los de `report/`. Su resumen es el de `specs/tasks.md` | 19 |
| Subagente | 22:25:04 | La sesión principal los sobrescribió 1 o 2 min después. Recreados byte a byte fuera del repo | 18 |

**Límites de la limpieza:**

- **Qué se leyó antes de ejecutar la skill:**
  - Las dos: `specs/constitution.md`, la fase 4 de `specs/tasks.md`, `SKILL.md` y `severity.md`.
  - La sesión principal, además, los ids de story de `intent/` (con `grep`) y los nombres de archivo de `report/`, sin abrirlos.
  - Ninguna leyó `notes/` ni `specs/plan.md`, aunque la skill lo cite como diseño.
- **Fuga pequeña, en las dos:**
  - La fase 4 de `tasks.md` ya decía «16 entradas», «1 falso positivo explicado, `states:loading`» y que al núcleo se le escapan S5 y R10.
  - No cambió ninguna decisión: la skill manda por regla los `states:*` sin prop a «Huecos».
  - Aun así, ninguna de las dos empezó del todo a ciegas.
- **Las dos ejecuciones se pisaron sin aviso.** La skill sobrescribe `report/` sin mirar si alguien lo ha cambiado. La ventaja: quedan dos ejecuciones en frío que se pueden comparar.

### Resultado frente a la lista de verdad

Las 16 entradas están en los informes de las dos ejecuciones y no se escapa ninguna. Severidad y nivel coinciden con la lista en 16 de 16. Las severidades de la lista salen de `phase1-findings.md` para R1–R10 y de `seeded-bugs.md` para S1–S5 y R11. Entre ejecuciones solo cambia el número de algunas filas de Dialog.

| # | `report/` (sesión principal) | Subagente | ¿Hay discrepancia? | Severidad (skill, J) | Lista | Nivel |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | button #1 | button #1 | D: `name.iconOnly` + axe `button-name` | Alta · A1 | Alta | Instancia ✓ |
| S2 | input-field #2 | input-field #2 | D: `label.visible`, `name.from`, `name.notFrom` + axe `label-title-only` | Media · M1 | Media | Instancia ✓ |
| S3 | dialog #2 | dialog #2 | D: `dismiss:Escape` | Media · M2 | Media | Componente ✓ |
| S4 | dialog #6 | dialog #7 | D: `headings[0].level` | Baja · B2 | Baja | Instancia ✓ |
| S5 | input-field #1 | input-field #1 | D: axe `color-contrast`. Nivel componente: J (`docs-show-story`) | Media · M3 | Media | Componente ✓ |
| R1 | dialog #1a | dialog #1b | D: `name.from` (sin nombre) | Alta · A1 | Alta | Componente ✓ |
| R2 | dialog #1b | dialog #1a | D: `name.from` (desde el disparador) | Media · M1 | Media | Componente ✓ |
| R3 | dialog #4 | dialog #4 | D: `description.linked` | Baja · B1 | Baja | Componente ✓ |
| R4 | dialog #3 | dialog #3 | D: `name` + `headings[0].text` | Media · M1 | Media | Instancia ✓ |
| R5 | dialog #7 | dialog #6 | D: `focusOrder` | Baja · B2 | Baja | Instancia ✓ |
| R6 | tabs #1 | tabs #1 | D: `name.required` + `name` | Baja · B2 | Baja | Instancia ✓ |
| R7 | tabs #2 | tabs #2 | D: `items` | Baja · B3 | Baja | Instancia ✓ |
| R8 | input-field #3 | input-field #3 | D: `autocomplete` | Media · M3 | Media | Instancia ✓ |
| R9 | button H1 | button H1 | D: `states:pressed`. Que es un hueco: J | Sin severidad · H | Sin severidad | Componente ✓ |
| R10 | button C1 | button C1 | J: candidata por la prop `href` del manifest | Baja · B5 | Baja | Componente ✓ |
| R11 | dialog #5 | dialog #5 | D: `dismiss:outside-click` | Baja · B4 | Baja | Componente ✓ |

- **Quién decide que hay discrepancia:** D en 15 y J en 1 (R10), igual que en la medición anterior.
- **Falsos positivos:** 1 en las dos, el de antes: button H2, `states:loading` (D; que sea un hueco es J). La intención pide un estado que SDS no ofrece, igual que en R9, pero la lista no lo recoge. Va en «Huecos», sin severidad.
- **Tabs:** solo R6 y R7. Ningún falso positivo.
- **Ni acierto ni falso positivo:**
  - `description.announced` (input-field) queda pendiente de lector. `phase1-findings.md` ya anotó que Orca no lee esa descripción.
  - `dismiss.visibleButton:acción` (dialog) cumple: «Cancel» cierra en las 3 stories.
- **Observaciones que no son discrepancias:**
  - En `report/`: story-button-icon-only abre con el botón enfocado, y el `dialog` tiene `modal=false` con el fondo `inert`. Sin intención, el informe las marca como «sin datos, no es discrepancia», así que no cuentan como falsos positivos.
  - La rejilla sin nombre de Body Bleed, candidata en la fase 1, no sale en ninguna ejecución: la skill no propone candidatas desde nodos sin intención.
- **R11, nota J desviada:** no es un falso positivo, pero resta.
  - Las dos ejecuciones añadieron por su cuenta «posible artefacto de la sonda» en dialog #5: las stories pasan `isDismissable` y el clic cae en `div.dialog-container`.
  - Según la lista, el fallo es real y tiene dos causas: `DialogModal` no pasa `isDismissable` a `RACModalOverlay`, y `.dialog-container` ocupa toda la ventana.
  - La fila D se mantiene, pero quien lea la nota puede descartar un fallo real. La medición anterior escribió «no lo parece»: esa seguridad venía de la lista.

### Diferencias con la medición anterior

`git diff main -- report/` muestra la ejecución de la sesión principal; la del subagente se comparó fuera del repo. En las tres (main y las dos en frío) son iguales las entradas detectadas, la severidad, el nivel y los falsos positivos. Cambian la numeración, la evidencia y la redacción:

1. **Numeración de Dialog.** La skill no fija el orden de las filas `a`/`b` ni el de las causas con la misma severidad y el mismo nivel:
   - main y `report/` ponen primero la fila Alta: R1 es #1a. El subagente sigue el orden de `compare`: R1 es #1b.
   - main y `report/` ponen `headings[0].level` (S4) en #6 y `focusOrder` (R5) en #7. El subagente, al revés.
2. **Evidencia del código de la story (`report/`).** Lo que main citaba de `links/` (`.dialog-title`) o solo del árbol ahora sale del código que devuelve `docs-show`:
   - S4: `elementType="h2"`.
   - R5: `<DialogClose>` va antes que el título.
   - R6: `<TabList>` sin `aria-label`.
   - R7: `<Tab id="neutral">Nuetral</Tab>`.

   Por qué: en una sesión limpia ese código está a mano, y `links/` no es un paso de la skill. Sostiene además notas J nuevas sobre dónde va el arreglo: en la story para S2, R6 y R7. Coinciden con la fase 1: «`TabList` acepta `aria-label`, la story no lo pasa».
3. **R11:** la nota J cambia de sentido (ver arriba).
4. **C1:**
   - Las dos ejecuciones reformulan la pregunta abierta.
   - `report/` añade una duda: «¿Button acepta `href`, o solo IconButton?». La medición anterior sabía que los dos comparten `AnchorOrButtonProps`; esta solo tenía el doc de IconButton.
   - La fase 1 lo resuelve: con `href`, `Button.tsx:26` pinta un enlace.
5. **S5:**
   - Esperado en `report/`: «Contraste ≥ 4.5:1 (WCAG AA, según axe)». Ya no dice que la intención no tiene ese dato; main ponía «Intención: sin datos. Regla WCAG 1.4.3 AA».
   - Story: «todas (1)» en las dos ejecuciones en frío, la convención de la skill para el nivel componente. main ponía el id.
6. **Motivos de severidad y notas:**
   - Algunos motivos se dicen de otra manera: «M3: WCAG 1.3.5» frente a «M3», y los de B2 y B4.
   - La relación entre dialog #3 y #1 está dicha al revés en main y en las dos ejecuciones en frío. Las dos cosas son ciertas.
   - Las dos ejecuciones en frío anotan que el manifest de Input field es el de TextareaField. Por eso no se puede comprobar en R8 la condición de M3 «el componente no da alternativa».
   - Solo en `report/`:
     - Por qué `heading.level` cumple: las otras dos stories dan h3.
     - R8 podría ser del componente si InputField no reenvía `autoComplete` (sin datos).
     - Las dos observaciones del apartado anterior.
   - Solo en el subagente: el rol de la descripción con poco contraste queda «sin datos», porque ningún criterio pedía `get_reality`.
   - Desaparecen de `report/`:
     - «`states:disabled` cumple por `isDisabled`» (button).
     - El paréntesis «la causa 1 tiene además una fila Media» (resumen de dialog).
     - «La story no muestra error ni campo obligatorio» (input-field).
7. **Forma:**
   - `report/` escribe el nivel en minúscula. La skill no lo fija.
   - `report/` usa punto decimal («4.5:1», «2.09:1»); main, coma. Es una regresión de estilo.
   - El subagente copió literalmente la plantilla del resumen («1 discrepancias», «1 J pendientes»). main y `report/` concuerdan en singular.

### Ambigüedades e improvisaciones de la skill

Ningún paso se bloqueó, no faltó ninguna herramienta y no hubo que cambiar la skill. Hubo que decidir sin guía en estos puntos:

1. **Ids completos de story para `test-run`.** La cabecera de `compare` da los cortos. Se pueden sacar de `intent/` con `grep` o de `get_intent`.
2. **Orden de las filas.** No se fija el de las filas `a`/`b` de una causa ni el de las causas con la misma severidad y nivel, así que los números de fila cambian entre ejecuciones. Propuesta:
   - Las filas `a`/`b`, de más a menos grave.
   - Entre causas, el orden de `compare`, o citar las filas por clave en las notas.
3. **Esperado de una violación de axe sin intención.** No está definido. Propuesta: «Intención: sin datos», más la regla de axe.
4. **Columna «Elemento».**
   - Pide rol y nombre «como en el árbol», pero el paso 5 solo deja llamar a `get_reality` para dos criterios: la descripción con poco contraste se queda sin rol.
   - Tampoco se define qué elemento lleva un hueco del manifest. Se usó «Button (manifest)», como `compare`.
5. **Atribución de axe con una sola story.**
   - «En todas las stories» se cumple siempre.
   - «Ningún arg ni prop la toca» no aclara el caso de input-field: la story pasa el texto de la descripción, pero no su color.
   - Se decidió por la propiedad que falla, el color.
6. **Manifest de otro componente** (IconButton en Button, TextareaField en Input field).
   - La skill pide anotarlo, pero no dice si se mantienen los huecos, la candidata y la condición de M3 «el componente no da alternativa».
   - Se mantuvieron, con la salvedad. La duda de C1 quedó en «Pregunta abierta».
7. **«Posible artefacto».**
   - La skill pide decir cómo comprobarlo, pero el paso 5 no deja hacerlo (`get_reality` con `steps`).
   - La nota queda abierta y, en R11, apunta en la dirección equivocada.
8. **Resumen.**
   - La plantilla no concuerda en singular.
   - No dice si «Agrupan <k> resultados de `compare`» cuenta los que van a «Huecos» o «Juicio». Las dos ejecuciones los contaron.
   - No dice cómo se cuenta una causa con filas `a`/`b` de distinta severidad. Se contó por la más grave.
9. **`test-run`** trae la instrucción «fix only what your change caused», que no aplica a una skill de solo lectura. Se ignoró.

### Tamaño y tiempo

Medidos repitiendo cada llamada fuera de la sesión. La CLI del núcleo (`npm run compare`, `npm run reality`) da el mismo texto que el MCP, y el MCP de Storybook se llamó por HTTP. Los tiempos por llamada son de esa repetición: ninguna herramienta MCP informa de su tamaño ni de su tiempo.

| Respuesta | Llamadas (principal · subagente) | Tamaño | Tiempo por llamada |
| --- | --- | --- | --- |
| `compare` | 4 · 4 | 6,4 KB: button 1,0 · input-field 1,3 · dialog 3,1 · tabs 1,0 | button 9 s (con el arranque del navegador) · input-field 2 s · dialog 27 s · tabs 3 s. Unos 42 s en total |
| `get_reality` | 6 · 5 | 8,1 KB · 7,4 KB: button 0,6 · icon-only 0,6 · input-field 0,7 (solo la principal) · dialog 2,5 · controlled 1,6 · body-bleed 2,1 | 2–4 s (Button, Input field) · 9–11 s (Dialog) |
| `test-run` | 4 · 4 | 3,6 KB: button 1,5 · input-field 1,8 · dialog 0,2 · tabs 0,1 | < 1 s |
| `docs-show` | 4 · 4 | 20,9 KB: buttons 5,3 · inputs 8,0 · dialog 5,1 · tabs 2,5 | < 0,5 s |
| `docs-show-story` | 1 · 1 | 0,25 KB | < 0,1 s |
| **Total** | 19 · 18 | **39,3 KB · 38,7 KB** | Unos 80 s de herramientas |

- **La `get_reality` de más de la sesión principal** es la de input-field. Sirvió para comprobar que la descripción está dentro de la raíz, y así dar la severidad que tendría `description.announced` (B1).
- **Informes, en KB:**

  | Informe | main | `report/` (principal) | Subagente |
  | --- | --- | --- | --- |
  | button | 3,3 | 3,8 | 3,6 |
  | input-field | 3,2 | 3,7 | 3,6 |
  | dialog | 5,0 | 5,2 | 5,2 |
  | tabs | 1,9 | 2,3 | 2,4 |

  Crecen por la evidencia del código y las notas nuevas.
- **Tiempo de la skill completa,** con el juicio y la escritura incluidos:
  - Subagente: 4 min 18 s (button 65 s, input-field 40 s, dialog 130 s, tabs 23 s).
  - Sesión principal: unos 4,5 min (de 22:26 a 22:30).

  Unos 80 s de ese tiempo son de las herramientas, casi todo de `compare` y `get_reality`.
- **`get_intent`:** la skill no lo usa. Devuelve texto, no el JSON: entre 0,25 y 0,42 KB, frente a los 0,9–2,4 KB del archivo de `intent/`.

### Lo aprendido en la medición limpia

1. **La detección no depende de haber leído la lista.** Dos ejecuciones en frío dan las 16 entradas, con la misma severidad, el mismo nivel y el mismo falso positivo. Lo que se mide es que la sesión no copia la lista, salvo por la fuga de `tasks.md`.
2. **No se mide la generalización.** Los criterios y los ejemplos de la skill se escribieron después de leer la lista, y se le parecen mucho:
   - «`name` y `headings[0].text`».
   - «Media · M2: Cancel cierra».
   - `name.required` en `tablist` como B2.
   - Una lista cerrada de candidatas que solo tiene `href`.

   Sigue siendo una calibración; lo nuevo es que la skill sola la aplica igual. La prueba de verdad es un fallo nuevo que no esté en la lista.
3. **La variación entre ejecuciones está en la forma, no en el fondo.** Salen las mismas filas y severidades, pero con distinta numeración. Mientras la skill no fije el orden, un número de fila («dialog #6») no sirve como referencia estable.
4. **Sin la lista, el juicio duda donde el código no llega** (R11, C1). Una nota J no puede apoyarse en una comprobación que la skill no deja hacer. Para que esas notas fueran D harían falta dos cosas:
   - Que `get_reality` diera la caja del elemento clicado frente a la ventana.
   - Que el manifest fuera el de Button.
5. **`docs-show` es más de la mitad de los bytes:** 20,9 de 39,3 KB, el 54 %.
   - La skill usa de él tres cosas: qué componente describe el doc, si tiene `href` y el código de las stories.
   - Es la respuesta que más choca con el principio 4 de la constitución.
   - El núcleo ya lee el manifest para `states:*`, así que `compare` podría dar las dos primeras.
6. **El código de la story es buena evidencia para atribuir.** Separa «se arregla en la story» de «se arregla en el componente». Lo hace mejor que la regla de `compare` de 2 stories o más, que con una sola story lo deja todo en instancia.
7. **Dos sesiones en el mismo árbol se pisan sin aviso.** Una medición debería correr en un worktree propio.
