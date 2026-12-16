# Tabs: intención frente a realidad

- **Generado:** 2026-12-16 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs`
- **Stories:** story-tabs
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-tabs` (describe Tabs)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

2 discrepancias por causa: 0 Alta · 0 Media · 2 Baja. Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 3 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | instancia | story-tabs | `tablist` (sin nombre) | Tiene nombre: «Estados» | Sin nombre | Baja · B2: sus pestañas sí tienen nombre | Árbol: `tablist` (sin nombre); `aria-label` y `aria-labelledby` ausentes. Pestañas con nombre: «Default», «Danger», «Positive», «Warning», «Nuetral». La story escribe `<TabList>` sin `aria-label` | `name.required` (D), `name` (D) |
| 2 | instancia | story-tabs | `tab` en la posición 5 | «Neutral» | «Nuetral» | Baja · B3 | Árbol: «Default», «Danger», «Positive», «Warning», «Nuetral». La story escribe `<Tab id="neutral">Nuetral</Tab>` | `items` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguna. El manifest no tiene ninguna prop de la lista cerrada (`href`).

## Juicio

Ninguno.

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (8):** `activation.configurable`, `keys.move:Arrows` [story-tabs], `keys.move:Home` [story-tabs], `keys.move:End` [story-tabs], `keys.wrap` [story-tabs], `activation.default` [story-tabs], `panel.focus` [story-tabs], `selected` [story-tabs]
- **No aplican (0):** ninguna

## Notas

- axe ve el estado inicial (la primera pestaña seleccionada) y no encuentra violaciones.
- `compare` solo sube una regla a componente si falla en 2 stories o más; con una sola story, todo sale como instancia. Nota J: los dos arreglos están en la story (`<TabList>` sin `aria-label`; texto de la pestaña). El manifest es de Tabs y no tiene `aria-label`; el de TabList: sin datos.
