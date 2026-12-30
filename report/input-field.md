# Input field: intención frente a realidad

- **Generado:** 2026-12-30 con la skill `a11y-report` · `sds/` en la rama `a11y-intent-diff`
- **Stories:** `story-input-field`
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-inputs` (describe TextareaField)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

1 discrepancias por causa: 0 Alta · 1 Media · 0 Baja. Además: 0 huecos sin severidad · 0 candidatas · 1 J pendientes. Agrupan 2 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | instancia | story-input-field | `textbox «I am a field»` | `autocomplete="email"` | `autocomplete` ausente | Media · M3: WCAG 1.3.5, el campo es `type="email"` | DOM: el textbox no tiene el atributo. La story no pasa `autoComplete` (`docs-show-story`) | `autocomplete` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno.

## Juicio

| Clave | Story | Elemento | Esperado | Real | Veredicto | Por qué |
| --- | --- | --- | --- | --- | --- | --- |
| `description.announced` | story-input-field | `textbox «I am a field»` | la descripción se oye al entrar | sin datos (lector). En el árbol: descripción «I am a description», enlazada con `aria-describedby` a un texto dentro del componente | Pendiente. Severidad si se confirma que no se oye: Baja · B1 | Que se oiga solo lo decide un lector. Nivel: instancia (D, provisional) → componente (J): el enlace lo pone InputField; la story solo da el texto |

**Cómo verificarlo:** con Orca (lo lanza el usuario con `--debug`), Tab hasta el campo y anotar la línea `SPEECH OUTPUT`; debe incluir «I am a description». NVDA de respaldo.

## Sin datos

- `description.announced`: falta la prueba con lector (ver Juicio).

## Cumple o no aplica

- **Cumplen (6):** `label.visible` [story-input-field], `name.from` [story-input-field], `name.notFrom` [story-input-field], `description.linked` [story-input-field], `focus.visible` [story-input-field], `type` [story-input-field]
- **No aplican (2):** `error` [story-input-field], `required` [story-input-field]

## Notas

- **#1 se arregla en la instancia:** el tipo de `InputField` ya acepta `autoComplete` (`Input.tsx:12`, comprobado con TypeScript); basta con pasarlo.
- **`error` y `required` siguen sin probarse:** la única story no tiene error y lleva `isRequired={false}`. «No aplica» no significa que cumplan.
- **Manifest:** el doc describe TextareaField, no InputField. No se ha usado para decidir ninguna fila.
- **axe** solo ve el estado inicial: sin violaciones. No avisa de un `autocomplete` ausente.
