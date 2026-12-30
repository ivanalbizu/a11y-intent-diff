# Input field: intención frente a realidad

**Con fallos sembrados por nosotros: no mide SDS tal como lo publica Figma.** Cuáles son, en [README.md](README.md).

- **Generado:** 2026-12-18 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs-2`
- **Stories:** story-input-field
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-inputs` (describe TextareaField)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

3 discrepancias por causa: 0 Alta · 3 Media · 0 Baja. Además: 0 huecos sin severidad · 0 candidatas · 1 J pendiente. Agrupan 5 resultados de `compare` (fallan o J) y 2 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | componente | story-input-field | texto de descripción «I am a description» | contraste mínimo 4.5:1 (WCAG AA) | 2.09:1 (#b3b3b3 sobre #ffffff, 16 px normal) | Media · M3 | axe `color-contrast` (impact serious) en `<span class="description">`. Componente (J): la descripción es una parte interna; la story solo le pasa el texto (`description="I am a description"`, `docs-show-story`), ningún arg toca su color | axe `color-contrast` (D) |
| 2 | instancia (D, provisional; J igual) | story-input-field | `textbox «I am a placeholder»` | etiqueta visible enlazada; nombre desde ella, nunca desde el placeholder | sin `<label>` asociado; nombre desde el placeholder | Media · M1 | `compare`: `labels.length = 0`; `aria-labelledby` ausente; CDP name.sources: placeholder. axe `label-title-only` (impact serious): «Only title used to generate label for form element». Nivel J instancia: el componente tiene la prop `label` (`docs-show`) y la story no la pasa (`docs-show-story`: solo `description`, `placeholder`, `type`, `isRequired`, `isDisabled`) | `label.visible` (D), `name.from` (D), `name.notFrom` (D), axe `label-title-only` (D) |
| 3 | instancia | story-input-field | `textbox «I am a placeholder»` | `autocomplete="email"` | `autocomplete` ausente | Media · M3 | `compare`: DOM, atributo `autocomplete` del textbox. El manifest no muestra ninguna prop de autocompletado (el doc es de TextareaField, ver Notas) | `autocomplete` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno.

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `description.announced` | story-input-field | `textbox «I am a placeholder»` | la descripción se oye al entrar | sin datos (lector); el árbol da la descripción «I am a description» y `description.linked` cumple | Pendiente. Severidad si se confirma que no se oye: Baja · B1 | No se puede escuchar desde aquí. Verificar con Orca (el usuario lo lanza con `--debug`): Tab hasta el campo y anotar la línea `SPEECH OUTPUT`; NVDA de respaldo. Nivel: instancia (D, provisional) → componente (J): la story pasa la descripción; si no se oyera, el fallo estaría en cómo el componente la enlaza, no en un arg |

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (3):** `description.linked` [story-input-field], `focus.visible` [story-input-field], `type` [story-input-field]
- **No aplican (2):** `error` [story-input-field], `required` [story-input-field]

## Notas

- axe analiza el estado inicial de la story.
- El doc del manifest (`sds-primitives-inputs`) describe TextareaField, no InputField: la prop `label` y la ausencia de una prop de autocompletado son las de TextareaField. `docs-show-story` sí muestra `<InputField>`.
- Solo hay una story: el nivel de #2 y de `description.announced` lo marca `compare` como provisional y lo decide la J (en Evidencia o en Por qué).
- No se llamó a `get_reality`: el texto de la descripción ya está en el árbol según `compare` y ninguna severidad dependía de una tecla o un clic.
