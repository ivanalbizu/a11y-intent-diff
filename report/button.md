# Button: intención frente a realidad

- **Generado:** 2026-12-16 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs`
- **Stories:** story-button, story-button-icon-only
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-buttons` (describe IconButton)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

1 discrepancia por causa: 1 Alta · 0 Media · 0 Baja. Además: 2 huecos sin severidad · 1 candidata · 0 J pendientes. Agrupan 3 resultados de `compare` (fallan o J) y 1 violación de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | instancia | story-button-icon-only | `button` (sin nombre) | Sin texto visible: `aria-label` no vacío | `aria-label` ausente; nombre vacío | Alta · A1 | Texto visible: ninguno; árbol: `button` (sin nombre), origen `none`. axe `button-name` (impact critical): «aria-label attribute does not exist or is empty». axe: instancia, solo falla en 1 de 2 stories y es el propio botón, no una parte interna | `name.iconOnly` (D), axe `button-name` (D) |

## Huecos entre intención y sistema

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | componente | todas (2) | Button (manifest) | Puede exponer «pressed» | Sin prop (`isSelected`, `isPressed`, `aria-pressed`, `pressed`) | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props, ninguna de esas. El doc describe IconButton (ver Notas) | `states:pressed` (D) |
| H2 | componente | todas (2) | Button (manifest) | Puede exponer «loading» | Sin prop (`isPending`, `isLoading`, `loading`) | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props, ninguna de esas. El doc describe IconButton (ver Notas) | `states:loading` (D) |

## Candidatas sin intención

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | componente | ninguna | Button | `keys.activate`: Enter y Espacio activan | sin datos: ninguna story pinta Button con `href` | Baja · B5 (si se confirma) | `href?: string` («A URL to link to») en `docs-show sds-primitives-buttons` (describe IconButton). Roles reales: `button «Hello world»` [story-button], `button` (sin nombre) [story-button-icon-only]; ninguno es `link`. Un `<a href>` se activa con Enter, no con Espacio | prop `href` (J) |

**Pregunta abierta:** C1: con `href`, ¿el diseño lo muestra como botón (y entonces Espacio debería activarlo) o se acepta que sea un enlace? Y antes: ¿Button acepta `href`, o solo IconButton, que es el componente que describe el doc?

## Juicio

Ninguno.

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (4):** `states:disabled`, `keys.activate:Enter`, `keys.activate:Space`, `name.from` [story-button]
- **No aplican (2):** `name.from` [story-button-icon-only], `name.iconOnly` [story-button]

## Notas

- axe ve el estado inicial de cada story; story-button no tiene violaciones.
- El doc del manifest (`sds-primitives-buttons`) describe **IconButton**, no Button: H1, H2 y C1 se apoyan en las props de IconButton. Si Button tiene otro manifest, esas tres filas pueden cambiar.
- story-button-icon-only abre con el botón enfocado (`focus.initial: button`); la intención no dice nada del foco inicial: sin datos, no es discrepancia.
- `compare` solo sube una regla a componente si falla en 2 stories o más: #1 es de instancia porque solo story-button-icon-only no tiene texto visible.
