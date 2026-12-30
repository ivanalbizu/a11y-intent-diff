# Button: intención frente a realidad

**Con fallos sembrados por nosotros: no mide SDS tal como lo publica Figma.** Cuáles son, en [README.md](README.md).

- **Generado:** 2026-12-18 con la skill `a11y-report` · `sds/` en la rama `seeded-bugs-2`
- **Stories:** story-button, story-button-icon-only
- **Fuentes:** `compare` (a11y-intent-diff) · axe vía `test-run` (estado inicial) · manifest `docs-show sds-primitives-buttons` (describe IconButton)
- **Tipo:** D = lo decidió el código (`compare` o axe); J = lo decidió la skill. Agrupar y asignar severidad es siempre J (criterios en `.claude/skills/a11y-report/severity.md`).

## Resumen

2 discrepancias por causa: 1 Alta · 1 Media · 0 Baja. Además: 2 huecos sin severidad · 1 candidata · 0 J pendientes. Agrupan 4 resultados de `compare` (fallan o J) y 1 violación de axe.

## Discrepancias

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | instancia | story-button-icon-only | `button` (sin nombre) | sin texto visible: `aria-label` no vacío | `aria-label` ausente; nombre vacío | Alta · A1 | `compare`: texto visible ninguno; árbol `button` (sin nombre). axe `button-name` (impact critical) en el mismo `<button>`: «aria-label attribute does not exist or is empty». Instancia: la violación solo está en esta story | `name.iconOnly` (D), axe `button-name` (D) |
| 2 | componente | todas (2) | `button «Hello world»`, `button` (sin nombre) | el foco se ve al llegar con Tab (WCAG 2.4.7) | sin cambio visible en las dos stories | Media · M3 | `compare`: Tab por 1 de 1 paradas; captura (±8 px) idéntica y estilos de foco iguales con y sin foco, en las dos stories | `focus.visible` (D) |

## Huecos entre intención y sistema

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| H1 | componente | todas (2) | Button (manifest) | puede exponer «pressed» | sin prop (`isSelected`, `isPressed`, `aria-pressed`, `pressed`) | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props, ninguna de pulsado. El doc describe IconButton (ver Notas) | `states:pressed` (D) |
| H2 | componente | todas (2) | Button (manifest) | puede exponer «loading» | sin prop (`isPending`, `isLoading`, `loading`) | Sin severidad · H | `docs-show sds-primitives-buttons`: 27 props, ninguna de carga. El doc describe IconButton (ver Notas) | `states:loading` (D) |

## Candidatas sin intención

| # | Nivel | Story | Elemento | Esperado | Real | Severidad | Evidencia | Claves (tipo) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | componente | ninguna | Button con `href` | `keys.activate`: Enter y Espacio activan | sin datos: ninguna story pinta Button con `href` | Baja · B5 (si se confirma que el diseño lo muestra como botón) | `docs-show sds-primitives-buttons` (describe IconButton): `href?: string` («A URL to link to»). Roles reales: `button «Hello world»` y `button` (sin nombre), según la evidencia de `compare`; ningún `link`. Un `<a href>` se activa con Enter, no con Espacio | prop `href` (J) |

**Pregunta abierta:** C1: ¿el diseño contempla un Button que navega (con `href`)? Si lo muestra con aspecto de botón, la intención debería decir si se espera rol `link` (solo Enter) o `button` (Enter y Espacio).

## Juicio

Ninguno.

## Sin datos

Ninguno.

## Cumple o no aplica

- **Cumplen (4):** `states:disabled`, `keys.activate:Enter`, `keys.activate:Space`, `name.from` [story-button]
- **No aplican (2):** `name.from` [story-button-icon-only], `name.iconOnly` [story-button]

## Notas

- axe analiza el estado inicial de cada story.
- El doc del manifest (`sds-primitives-buttons`) describe IconButton, no Button: los huecos H1 y H2 y la candidata C1 se apoyan en las props de IconButton. Si Button tuviera otras props, sin datos.
- #2: `focus.visible` lo comprueba el núcleo sin clave de intención. Cómo verificarlo a mano: Tab hasta el botón en Storybook y mirar si aparece anillo o cambio de estilo.
- No se llamó a `get_reality`: los roles que pide la candidata C1 ya están en la evidencia de `compare` y ninguna severidad dependía de una tecla o un clic.
