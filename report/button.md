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
| 1 | Instancia | story-button-icon-only | `button` (sin nombre) | Sin texto visible: `aria-label` no vacío | `aria-label` ausente; nombre vacío. Dentro, solo un `image` | Alta · A1 | Árbol: `button` (sin nombre) → `image`; texto visible: ninguno. axe `button-name` (critical): «aria-label attribute does not exist or is empty» | `name.iconOnly` (D), axe `button-name` (D) |

## Huecos entre intención y sistema

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | Componente | todas (2) | Button (manifest) | Puede exponer «pressed» | Sin prop `isSelected`, `isPressed`, `aria-pressed` ni `pressed` | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props (doc de IconButton) | `states:pressed` (D) |
| H2 | Componente | todas (2) | Button (manifest) | Puede exponer «loading» | Sin prop `isPending`, `isLoading` ni `loading` | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props (doc de IconButton) | `states:loading` (D) |

## Candidatas sin intención

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | Componente | ninguna | Button con `href` | `keys.activate`: Enter y Espacio | sin datos: ninguna story pinta Button con `href` | Baja · B5, si el diseño lo muestra como botón | Prop `href` («A URL to link to») en `docs-show sds-primitives-buttons` (doc de IconButton). `get_reality`: rol `button` en las 2 stories. Un `<a href>` se activa con Enter, no con Espacio (HTML) | prop `href` (J) |

**Pregunta abierta:** C1: ¿Button con `href` es un enlace (se anuncia como enlace y se activa solo con Enter) o un botón (Enter y Espacio)? Lo decide el diseño. Para comprobarlo en el árbol hace falta una story que pinte Button con `href`.

## Juicio

Ninguno.

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (4):** `states:disabled`, `keys.activate:Enter`, `keys.activate:Space`, `name.from` [story-button]
- **No aplican (2):** `name.from` [story-button-icon-only], `name.iconOnly` [story-button]

## Notas

- **Límite de la evidencia:** el doc `sds-primitives-buttons` describe IconButton, no Button. H1, H2 y C1 (y `states:disabled`, que cumple por `isDisabled`) se apoyan en las props de IconButton: las de Button no se ven en el manifest.
- axe solo ve el estado inicial. En story-button no da violaciones.
