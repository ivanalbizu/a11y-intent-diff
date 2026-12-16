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
| 1 | componente | todas (1) | texto de descripción «I am a description» | Contraste ≥ 4.5:1 (WCAG AA, según axe) | 2.09:1 (`#b3b3b3` sobre `#ffffff`, 16px normal) | Media · M3 | axe `color-contrast` (impact serious) en `span.description`. Componente (J): parte interna; la story solo pasa el texto (`description="I am a description"`), no el color (`docs-show-story`) | axe `color-contrast` (D) |
| 2 | instancia | story-input-field | `textbox «I am a placeholder»` | Etiqueta visible enlazada; nombre desde ella, no desde el placeholder | Sin `<label>` asociado; nombre desde el placeholder | Media · M1 | `labels.length = 0`; `aria-labelledby` ausente; CDP `name.sources`: placeholder. axe `label-title-only` (impact serious): «Only title used to generate label for form element». La story no pasa `label` | `label.visible` (D), `name.from` (D), `name.notFrom` (D), axe `label-title-only` (D) |
| 3 | instancia | story-input-field | `textbox «I am a placeholder»` | `autocomplete="email"` | `autocomplete` ausente | Media · M3 | DOM: el `input` (`type="email"`) no tiene `autocomplete`. M3 (1.3.5): el manifest disponible (TextareaField) no tiene prop `autoComplete`; el de InputField, sin datos | `autocomplete` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguna. El manifest no tiene ninguna prop de la lista cerrada (`href`).

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `description.announced` | story-input-field | `textbox «I am a placeholder»` | La descripción se oye al entrar | sin datos (lector). Árbol: descripción «I am a description» por `aria-describedby`, texto dentro de la raíz (`inRoot: true`) | Pendiente. Si se confirma que no se oye: Baja · B1 | No puedo escuchar. Verificar con Orca (lanzado con `--debug`): Tab hasta el campo y anotar la línea `SPEECH OUTPUT`. NVDA de respaldo |

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (2):** `description.linked` [story-input-field], `type` [story-input-field]
- **No aplican (2):** `error` [story-input-field], `required` [story-input-field]

## Notas

- axe ve el estado inicial: el campo vacío, sin error.
- El doc del manifest (`sds-primitives-inputs`) describe **TextareaField**, no InputField. La story sí usa `InputField` (`docs-show-story`). La parte de M3 en #3 que dice que el componente no da alternativa se apoya en las props de TextareaField.
- `compare` solo sube una regla a componente si falla en 2 stories o más; con una sola story, #2 y #3 salen como instancia. Nota J: #2 se arregla en la story (no pasa `label`). #3 puede ser de componente si InputField no reenvía `autoComplete`, pero sin el manifest de InputField: sin datos.
- #1 es de componente por juicio (parte interna que la story no configura), no porque falle en varias stories: solo hay una.
