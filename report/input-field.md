# Input field: intención frente a realidad

- **Generado:** 2026-12-16 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs`
- **Stories:** story-input-field
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-inputs` (describe TextareaField)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

3 discrepancias por causa: 0 Alta · 3 Media · 0 Baja. Además: 0 huecos sin severidad · 0 candidatas · 1 J pendiente. Agrupan 5 resultados de `compare` (fallan o J) y 2 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Componente | story-input-field | Descripción del campo: `span.description` «I am a description» | Intención: sin datos. Regla WCAG 1.4.3 AA: contraste ≥ 4,5:1 | 2,09:1 (#b3b3b3 sobre #ffffff, 16 px, normal) | Media · M3 | axe `color-contrast` (serious). Componente (J): la story solo pasa el texto (`description="I am a description"`), sin clase ni estilo, así que el color sale del componente | axe `color-contrast` (D) |
| 2 | Instancia | story-input-field | `textbox «I am a placeholder»` | Nombre desde una etiqueta visible enlazada; nunca desde el placeholder | Nombre desde `placeholder`; sin `<label>` ni `aria-labelledby` | Media · M1 | CDP `name.sources`: placeholder; `labels.length = 0`. axe `label-title-only` (serious): «Only title used to generate label» (el `title` está vacío) | `label.visible` (D), `name.from` (D), `name.notFrom` (D), axe `label-title-only` (D) |
| 3 | Instancia | story-input-field | `textbox «I am a placeholder»` | `autocomplete="email"` | `autocomplete` ausente | Media · M3: WCAG 1.3.5 | DOM: atributo `autocomplete` del textbox (`type="email"`) | `autocomplete` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno. El doc del manifest no tiene `href`.

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `description.announced` | story-input-field | `textbox «I am a placeholder»` | La descripción se oye al entrar en el campo | sin datos (lector). En el árbol: «I am a description», enlazada (`description.linked` cumple) | Pendiente. Si no se oye: Baja · B1 | El código no oye. Para verificarlo: el usuario lanza Orca con `--debug`, Tab hasta el campo, y se anota la línea `SPEECH OUTPUT`. NVDA de respaldo |

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (2):** `description.linked` [story-input-field], `type` [story-input-field]
- **No aplican (2):** `error` [story-input-field], `required` [story-input-field]: la story no muestra error ni campo obligatorio

## Notas

- **Límite de la evidencia:** el doc `sds-primitives-inputs` describe TextareaField, no Input field. Ninguna regla de Input field depende del manifest, así que no afecta a este informe.
- `compare` atribuye #2 y #3 a la instancia porque solo hay una story (límite conocido: con una sola story no puede subir una regla a componente).
- axe solo ve el estado inicial.
