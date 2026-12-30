# Tabs: intención frente a realidad

**Con fallos sembrados por nosotros: no mide SDS tal como lo publica Figma.** Cuáles son, en [README.md](README.md).

- **Generado:** 2026-12-18 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs-2`
- **Stories:** story-tabs
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-tabs` (describe Tabs)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

4 discrepancias por causa: 0 Alta · 2 Media · 2 Baja. Además: 0 huecos sin severidad · 0 candidatas · 0 J pendientes. Agrupan 5 resultados de `compare` (fallan o J) y 0 violaciones de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | instancia (D, provisional) → componente (J) | story-tabs | `tablist` (sin nombre) | activación automática: la flecha selecciona | manual: la flecha solo mueve el foco | Media · M2: Enter activa la pestaña enfocada | `compare`: tras ArrowRight, foco en pestaña 2 y seleccionada pestaña 1. Pregunta (J): ¿alguna tecla activa cuando la flecha no lo hace? `get_reality` con pasos foco en `tab «Default»` → ArrowRight → Enter: `tab «Danger» [focused, selected]` y `tabpanel «Danger»` (D). Nivel J componente: la story no pasa `keyboardActivation` (`docs-show-story`) y el manifest dice que su valor por defecto es `'automatic'` | `activation.default` (D) |
| 2 | instancia (D, provisional) → componente (J) | story-tabs | `tabpanel «Default»` | el foco se ve al llegar con Tab (WCAG 2.4.7) | sin cambio visible | Media · M3 | `compare`: Tab por 2 de 2 paradas; en el panel, captura (±8 px) idéntica y estilos de foco iguales (la pestaña sí cumple). Nivel J componente: el estilo de foco del panel es interno; la story solo le pasa el texto (`docs-show-story`) | `focus.visible` (D) |
| 3 | instancia (D, provisional; J igual) | story-tabs | `tablist` (sin nombre) | tiene nombre: «Estados» | sin nombre | Baja · B2: las pestañas sí tienen nombre | `compare`: árbol `tablist` (sin nombre); `aria-label` y `aria-labelledby` ausentes. Nivel J instancia: el nombre es un valor de instancia («Estados») y la story no le da ninguno a `<TabList>` (`docs-show-story`) | `name.required` (D), `name` (D) |
| 4 | instancia | story-tabs | `tab «Nuetral»` (posición 5) | Default, Danger, Positive, Warning, Neutral | «Nuetral» en lugar de «Neutral» | Baja · B3 | `compare`: árbol «Default», «Danger», «Positive», «Warning», «Nuetral». `docs-show-story`: `<Tab id="neutral">Nuetral</Tab>` | `items` (D) |

## Huecos entre intención y sistema

Ninguno.

## Candidatas sin intención

Ninguno.

## Juicio

Ninguno.

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (7):** `activation.configurable`, `keys.move:Arrows` [story-tabs], `keys.move:Home` [story-tabs], `keys.move:End` [story-tabs], `keys.wrap` [story-tabs], `panel.focus` [story-tabs], `selected` [story-tabs]
- **No aplican (0):** ninguna

## Notas

- axe analiza el estado inicial de la story: 0 violaciones.
- Solo hay una story: el nivel de #1, #2 y #3 lo marca `compare` como provisional y lo decide la J (en Evidencia).
- #1: `activation.configurable` cumple (existe `keyboardActivation`), pero el valor por defecto real no coincide con el que documenta el manifest.
- 1 llamada a `get_reality` con `steps` (de un tope de 3), para decidir entre M2 y A2 en #1.
- `docs-show-story` repitió el código que ya daba `docs-show` (Tabs solo tiene una story).
