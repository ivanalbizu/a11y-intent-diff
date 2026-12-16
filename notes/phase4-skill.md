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
