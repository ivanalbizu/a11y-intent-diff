# Fase 4b: generalización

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
5. **El foco visible necesita código, no juicio:** capturas con y sin foco (registro, «Lo aprendido al sembrar», punto 5). Candidato para el núcleo o para la fase 5.
6. **El elemento de una J de cierre** debería ser el botón que tendría que cerrar («Cancel»), no el que cierra. Candidato para la tabla J de `SKILL.md`.
