# Tabs: intención frente a realidad

- **Generado:** 2026-12-30 con la skill `a11y-report` · `sds/` en la rama `a11y-intent-diff`
- **Stories:** `story-tabs`
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-tabs` (describe Tabs)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

3 discrepancias por causa: 0 Alta · 1 Media · 2 Baja. Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 4 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | instancia (D, provisional) → componente (J) | todas (1) | `tabpanel «Default»` | el foco se ve al llegar con Tab | sin cambio visible | Media · M3: WCAG 2.4.7 | captura idéntica con y sin foco, y mismos estilos. J: la story solo pasa `id` a `TabPanel`; el estilo es del componente (`tab.css:46-49`: `outline: none`, sin estilo de foco) | `focus.visible` (D) |
| 2 | instancia (D, provisional; J igual) | story-tabs | `tablist` (sin nombre) | tiene nombre: «Estados» | sin nombre | Baja · B2: las 5 pestañas sí tienen nombre | `aria-label` y `aria-labelledby` ausentes. J: el nombre depende de una prop que da la story, y su `<TabList>` no lleva ninguna | `name.required` (D), `name` (D) |
| 3 | instancia | story-tabs | `tab «Nuetral»` | «Neutral» (posición 5) | «Nuetral» | Baja · B3: errata, no cambia la función | árbol: «Default», «Danger», «Positive», «Warning», «Nuetral» | `items` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno.

## Juicio

Ninguno.

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (8):** `activation.configurable`, `keys.move:Arrows` [story-tabs], `keys.move:Home` [story-tabs], `keys.move:End` [story-tabs], `keys.wrap` [story-tabs], `activation.default` [story-tabs], `panel.focus` [story-tabs], `selected` [story-tabs]
- **No aplican (0):** ninguna

## Notas

- **#1 y `panel.focus`:** que el panel reciba el foco es lo que pide la intención y cumple. Lo que falta es que se vea.
- **#1, alcance:** solo se ha probado el panel «Default». Los otros cuatro usan la misma clase, pero no se han medido.
- **#2 se arregla en la instancia:** el tipo de `TabList` incluye `aria-label` y `aria-labelledby`. El componente no obliga a ponerlos.
- **axe** solo ve el estado inicial: sin violaciones. No avisa de ninguna de las tres.
